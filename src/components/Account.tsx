import { useRouter, useShared } from "@void/solid";
import { Check, Copy, KeyRound, KeySquare, LogOut, Plus } from "lucide-solid";
import { createSignal, Show } from "solid-js";
import { fetch } from "void/client";
import { auth } from "../client/auth.ts";
import { failureKey } from "../client/errors.ts";
import { toast } from "../client/toast.ts";
import { translator, type Scope } from "../i18n.ts";
import type { Provider } from "../server/providers.ts";
import type { VesperScope } from "../server/resources.ts";
import type { Shared } from "../types.ts";
import BrandIcon, { BRANDS } from "./BrandIcon.tsx";
import Button from "./Button.tsx";
import Dialog from "./Dialog.tsx";
import { Checks, Input } from "./Field.tsx";
import { List, Row, Section } from "./List.tsx";
import Page from "./Page.tsx";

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

  async function attempt(run: () => Promise<{ error: Failure }>, done: string) {
    setBusy(true);
    const { error: failure } = await run();
    setBusy(false);
    if (failure) {
      toast("error", t(failureKey(failure)));
      return false;
    }
    toast("success", done);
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
      toast("error", t("error.generic"));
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
            <Row icon={<KeyRound size={15} />} title={passkey.name || "Passkey"}>
              <Button
                tone="link"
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
        <Button onClick={() => setAddingPasskey(true)} icon={<Plus size={16} />}>
          {t("account.addPasskey")}
        </Button>
      </Section>

      <Section title={t("tokens.title")}>
        <List each={props.tokens} empty={t("tokens.none")}>
          {(token) => (
            <Row
              icon={<KeySquare size={15} />}
              title={token.name}
              detail={[`${token.start}…`, ...token.scopes.map((scope) => t(`scope.${scope}`))].join(
                " · ",
              )}
            >
              <Button
                tone="link"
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
        <Button onClick={() => setAddingToken(true)} icon={<Plus size={16} />}>
          {t("tokens.new")}
        </Button>
      </Section>

      <Show when={props.providers.length}>
        <Section title={t("account.methods")}>
          <List each={props.providers}>
            {(provider) => {
              const linked = () => props.accounts.find((item) => item.providerId === provider);
              return (
                <Row icon={<BrandIcon brand={provider} />} title={BRANDS[provider].title}>
                  <Show
                    when={linked()}
                    fallback={
                      <Button
                        tone="link"
                        action={async () => {
                          const { error: failure } = await auth.linkSocial({
                            provider,
                            callbackURL: "/",
                          });
                          if (failure) toast("error", t(failureKey(failure)));
                        }}
                      >
                        {t("account.link")}
                      </Button>
                    }
                  >
                    {(account) => (
                      <Button
                        tone="link"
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

      <Button
        action={async () => {
          await auth.signOut();
          window.location.assign("/");
        }}
        icon={<LogOut size={16} />}
      >
        {t("account.signOut")}
      </Button>

      <Dialog open={confirmation() !== null} title={confirmation()?.title ?? ""} onClose={close}>
        <p>{confirmation()?.body}</p>
        <div data-actions data-row>
          <Button onClick={close}>{t("dialog.cancel")}</Button>
          <Button
            tone="destructive"
            loading={busy()}
            action={async () => {
              const current = confirmation();
              if (current && (await attempt(current.run, current.done))) close();
            }}
          >
            {confirmation()?.action}
          </Button>
        </div>
      </Dialog>

      <Dialog open={addingPasskey()} title={t("account.addPasskey")} onClose={close}>
        <form
          data-stack
          onSubmit={(event) => {
            event.preventDefault();
            void addPasskey();
          }}
        >
          <p>{t("passkey.hint")}</p>
          <Input label={t("passkey.name")} value={passkeyName()} onInput={setPasskeyName} />
          <div data-actions data-row>
            <Button onClick={close}>{t("dialog.cancel")}</Button>
            <Button tone="primary" type="submit" loading={busy()}>
              {t("passkey.create")}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={addingToken()} title={t("tokens.new")} onClose={close}>
        <Show
          when={created()}
          fallback={
            <form
              data-stack
              onSubmit={(event) => {
                event.preventDefault();
                void createToken();
              }}
            >
              <p>{t("tokens.hint")}</p>
              <Input label={t("tokens.name")} required value={tokenName()} onInput={setTokenName} />
              <Checks
                label={t("tokens.scopes")}
                value={scopes()}
                options={props.scopes.map((scope) => ({
                  value: scope,
                  label: t(`scope.${scope}`),
                }))}
                onChange={setScopes}
              />
              <div data-actions data-row>
                <Button onClick={close}>{t("dialog.cancel")}</Button>
                <Button
                  tone="primary"
                  type="submit"
                  loading={busy()}
                  disabled={scopes().length === 0}
                >
                  {t("tokens.create")}
                </Button>
              </div>
            </form>
          }
        >
          {(key) => (
            <div data-stack>
              <p>{t("tokens.once")}</p>
              <code data-secret>{key()}</code>
              <div data-actions data-row>
                <Button
                  action={async () => {
                    await navigator.clipboard.writeText(key());
                    setCopied(true);
                    toast("success", t("tokens.copied"));
                  }}
                >
                  <Show when={copied()} fallback={<Copy size={16} />}>
                    <Check size={16} />
                  </Show>
                  {copied() ? t("tokens.copied") : t("tokens.copy")}
                </Button>
                <Button tone="primary" onClick={close}>
                  {t("tokens.done")}
                </Button>
              </div>
            </div>
          )}
        </Show>
      </Dialog>
    </Page>
  );
}
