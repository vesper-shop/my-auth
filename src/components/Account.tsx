import { useRouter, useShared } from "@void/solid";
import { Check, Copy, KeyRound, KeySquare, LogOut, Plus } from "lucide-solid";
import { createSignal, For, Show, type JSX } from "solid-js";
import { toast } from "somoto";
import { fetch } from "void/client";
import { createAction } from "../client/action.ts";
import { auth } from "../client/auth.ts";
import { failureKey } from "../client/errors.ts";
import { translator, type Scope } from "../i18n.ts";
import type { Provider } from "../server/providers.ts";
import type { VesperScope } from "../server/resources.ts";
import type { Shared } from "../types.ts";
import BrandIcon, { BRANDS } from "./BrandIcon.tsx";
import { List, Row, Section } from "./List.tsx";
import Page from "./Page.tsx";
import Spinner from "./Spinner.tsx";
import { Button } from "./ui/button.tsx";
import { Checkbox, CheckboxControl, CheckboxInput, CheckboxLabel } from "./ui/checkbox.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPortal,
  DialogTitle,
} from "./ui/dialog.tsx";
import { TextField, TextFieldInput, TextFieldLabel } from "./ui/text-field.tsx";

type Failure = object | null;

interface Confirmation {
  title: string;
  body: string;
  action: string;
  done: string;
  run: () => Promise<{ error: Failure }>;
}

export default function Account(props: {
  providers: Provider[];
  passkeys: { id: string; name: string | null }[];
  accounts: { id: string; providerId: string }[];
  tokens: { id: string; name: string; start: string; scopes: Scope[] }[];
  scopes: VesperScope[];
}) {
  const shared = useShared<Shared>();
  const router = useRouter();
  const t = translator(shared.locale);
  const user = shared.user!;
  const [busy, setBusy] = createSignal(false);
  const [confirmation, setConfirmation] = createSignal<Confirmation | null>(null);
  const [addingPasskey, setAddingPasskey] = createSignal(false);
  const [passkeyName, setPasskeyName] = createSignal("");
  const [addingToken, setAddingToken] = createSignal(false);
  const [tokenName, setTokenName] = createSignal("");
  const [scopes, setScopes] = createSignal<VesperScope[]>([]);
  const [created, setCreated] = createSignal("");
  const [copied, setCopied] = createSignal(false);
  const signOut = createAction(async () => {
    await auth.signOut();
    window.location.assign("/");
  });
  const copy = createAction(async () => {
    await navigator.clipboard.writeText(created());
    setCopied(true);
    toast.success(t("tokens.copied"));
  });

  async function attempt(run: () => Promise<{ error: Failure }>, done: string) {
    setBusy(true);
    const { error: failure } = await run();
    setBusy(false);
    if (failure) {
      toast.error(t(failureKey(failure)));
      return false;
    }
    toast.success(done);
    await router.refresh();
    return true;
  }

  async function addPasskey() {
    const name = passkeyName().trim();
    const added = await attempt(
      () => auth.passkey.addPasskey(name ? { name } : {}),
      t("toast.passkeyAdded"),
    );
    if (added) {
      setPasskeyName("");
      close();
    }
  }

  async function createToken() {
    setBusy(true);
    try {
      const { key } = await fetch("/api/tokens", {
        method: "POST",
        body: { name: tokenName(), scopes: scopes() },
      });
      setCreated(key);
      setTokenName("");
      setScopes([]);
      await router.refresh();
    } catch {
      toast.error(t("error.generic"));
    }
    setBusy(false);
  }

  function close() {
    setConfirmation(null);
    setAddingPasskey(false);
    setAddingToken(false);
    setCreated("");
    setCopied(false);
  }

  return (
    <Page title={user.name} lede={user.email}>
      <Section title={t("account.passkeys")}>
        <List each={props.passkeys} empty={t("account.noPasskeys")}>
          {(passkey) => (
            <Row icon={<KeyRound />} title={passkey.name || "Passkey"}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setConfirmation({
                    title: t("confirm.removePasskey"),
                    body: t("confirm.removePasskeyBody", { name: passkey.name || "Passkey" }),
                    action: t("account.remove"),
                    done: t("toast.passkeyRemoved"),
                    run: () => auth.passkey.deletePasskey({ id: passkey.id }),
                  })
                }
              >
                {t("account.remove")}
              </Button>
            </Row>
          )}
        </List>
        <Button variant="outline" onClick={() => setAddingPasskey(true)}>
          <Plus />
          {t("account.addPasskey")}
        </Button>
      </Section>

      <Section title={t("tokens.title")}>
        <List each={props.tokens} empty={t("tokens.none")}>
          {(token) => (
            <Row
              icon={<KeySquare />}
              title={token.name}
              detail={[`${token.start}…`, ...token.scopes.map((scope) => t(`scope.${scope}`))].join(
                " · ",
              )}
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setConfirmation({
                    title: t("confirm.revokeToken"),
                    body: t("confirm.revokeTokenBody", { name: token.name }),
                    action: t("tokens.revoke"),
                    done: t("toast.tokenRevoked"),
                    run: () => auth.apiKey.delete({ keyId: token.id }),
                  })
                }
              >
                {t("tokens.revoke")}
              </Button>
            </Row>
          )}
        </List>
        <Button variant="outline" onClick={() => setAddingToken(true)}>
          <Plus />
          {t("tokens.new")}
        </Button>
      </Section>

      <Show when={props.providers.length}>
        <Section title={t("account.methods")}>
          <List each={props.providers}>
            {(provider) => {
              const linked = () => props.accounts.find((item) => item.providerId === provider);
              const link = createAction(async () => {
                const { error: failure } = await auth.linkSocial({ provider, callbackURL: "/" });
                if (failure) toast.error(t(failureKey(failure)));
              });
              return (
                <Row icon={<BrandIcon brand={provider} />} title={BRANDS[provider].title}>
                  <Show
                    when={linked()}
                    fallback={
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={link.pending()}
                        onClick={link.run}
                      >
                        <Spinner when={link.pending()} />
                        {t("account.link")}
                      </Button>
                    }
                  >
                    {(account) => (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={props.accounts.length === 1}
                        onClick={() =>
                          setConfirmation({
                            title: t("confirm.unlink", { provider: BRANDS[provider].title }),
                            body: t("confirm.unlinkBody"),
                            action: t("account.unlink"),
                            done: t("toast.unlinked", { provider: BRANDS[provider].title }),
                            run: () => auth.unlinkAccount({ accountId: account().id }),
                          })
                        }
                      >
                        {t("account.unlink")}
                      </Button>
                    )}
                  </Show>
                </Row>
              );
            }}
          </List>
        </Section>
      </Show>

      <Button variant="outline" disabled={signOut.pending()} onClick={signOut.run}>
        <Spinner when={signOut.pending()} icon={<LogOut />} />
        {t("account.signOut")}
      </Button>

      <PageDialog
        open={confirmation() !== null}
        title={confirmation()?.title ?? ""}
        onClose={close}
      >
        <DialogDescription>{confirmation()?.body}</DialogDescription>
        <DialogFooter class="grid grid-cols-2">
          <Button variant="outline" onClick={close}>
            {t("dialog.cancel")}
          </Button>
          <Button
            variant="destructive"
            disabled={busy()}
            onClick={async () => {
              const current = confirmation();
              if (current && (await attempt(current.run, current.done))) close();
            }}
          >
            <Spinner when={busy()} />
            {confirmation()?.action}
          </Button>
        </DialogFooter>
      </PageDialog>

      <PageDialog open={addingPasskey()} title={t("account.addPasskey")} onClose={close}>
        <form
          class="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void addPasskey();
          }}
        >
          <DialogDescription>{t("passkey.hint")}</DialogDescription>
          <TextField value={passkeyName()} onChange={setPasskeyName}>
            <TextFieldLabel>{t("passkey.name")}</TextFieldLabel>
            <TextFieldInput maxLength={60} />
          </TextField>
          <DialogFooter class="grid grid-cols-2">
            <Button variant="outline" onClick={close}>
              {t("dialog.cancel")}
            </Button>
            <Button type="submit" disabled={busy()}>
              <Spinner when={busy()} />
              {t("passkey.create")}
            </Button>
          </DialogFooter>
        </form>
      </PageDialog>

      <PageDialog open={addingToken()} title={t("tokens.new")} onClose={close}>
        <Show
          when={created()}
          fallback={
            <form
              class="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void createToken();
              }}
            >
              <DialogDescription>{t("tokens.hint")}</DialogDescription>
              <TextField required value={tokenName()} onChange={setTokenName}>
                <TextFieldLabel>{t("tokens.name")}</TextFieldLabel>
                <TextFieldInput maxLength={60} />
              </TextField>
              <fieldset class="grid gap-3">
                <legend class="mb-3 text-sm font-medium">{t("tokens.scopes")}</legend>
                <For each={props.scopes}>
                  {(scope) => (
                    <Checkbox
                      class="flex items-center gap-2"
                      checked={scopes().includes(scope)}
                      onChange={(checked: boolean) =>
                        setScopes((list) =>
                          checked ? [...list, scope] : list.filter((item) => item !== scope),
                        )
                      }
                    >
                      <CheckboxInput />
                      <CheckboxControl />
                      <CheckboxLabel>{t(`scope.${scope}`)}</CheckboxLabel>
                    </Checkbox>
                  )}
                </For>
              </fieldset>
              <DialogFooter class="grid grid-cols-2">
                <Button variant="outline" onClick={close}>
                  {t("dialog.cancel")}
                </Button>
                <Button type="submit" disabled={busy() || scopes().length === 0}>
                  <Spinner when={busy()} />
                  {t("tokens.create")}
                </Button>
              </DialogFooter>
            </form>
          }
        >
          {(key) => (
            <div class="grid gap-4">
              <DialogDescription>{t("tokens.once")}</DialogDescription>
              <code
                data-secret
                class="bg-muted rounded-md border p-3 font-mono text-[0.8125rem] break-all select-all"
              >
                {key()}
              </code>
              <DialogFooter class="grid grid-cols-2">
                <Button variant="outline" disabled={copy.pending()} onClick={copy.run}>
                  <Show when={copied()} fallback={<Copy />}>
                    <Check />
                  </Show>
                  {copied() ? t("tokens.copied") : t("tokens.copy")}
                </Button>
                <Button onClick={close}>{t("tokens.done")}</Button>
              </DialogFooter>
            </div>
          )}
        </Show>
      </PageDialog>
    </Page>
  );
}

/** One modal of this page: a shadcn Dialog driven by the page's own open state. */
function PageDialog(props: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: JSX.Element;
}) {
  return (
    <Dialog open={props.open} onOpenChange={(open) => open || props.onClose()}>
      <DialogPortal>
        <DialogContent class="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{props.title}</DialogTitle>
          </DialogHeader>
          {props.children}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
