import { useRouter, useShared } from "@void/solid";
import { Bot, Check, Copy, KeyRound, KeySquare, LogOut, Plus } from "lucide-solid";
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
import { Avatar } from "./ui/avatar.tsx";
import { Button } from "./ui/button.tsx";
import { Checkbox } from "./ui/checkbox.tsx";
import { Field } from "./ui/field.tsx";
import { Modal } from "./ui/modal.tsx";
import { Spinner } from "./ui/spinner.tsx";
import { Toaster } from "./ui/toaster.tsx";

type Failure = object | null;

interface Confirmation {
  title: string;
  body: string;
  action: string;
  done: string;
  run: () => Promise<{ error: Failure }>;
}

type Open = "passkey" | "token" | "confirm" | null;

export default function Account(props: {
  providers: Provider[];
  passkeys: { id: string; name: string | null }[];
  accounts: { id: string; providerId: string }[];
  tokens: { id: string; name: string; start: string; scopes: Scope[] }[];
  scopes: VesperScope[];
  agents: { id: string; createdAt: number }[];
}) {
  const shared = useShared<Shared>();
  const router = useRouter();
  const t = translator(shared.locale);
  const user = shared.user!;
  const [busy, setBusy] = createSignal(false);
  // What is open is kept apart from what it shows, so a closing dialog keeps its content
  // until its exit animation ends.
  const [open, setOpen] = createSignal<Open>(null);
  const [confirmation, setConfirmation] = createSignal<Confirmation | null>(null);
  const [passkeyName, setPasskeyName] = createSignal("");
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

  function confirm(next: Confirmation) {
    setConfirmation(next);
    setOpen("confirm");
  }

  function openToken() {
    setTokenName("");
    setScopes([]);
    setCreated("");
    setCopied(false);
    setOpen("token");
  }

  function openPasskey() {
    setPasskeyName("");
    setOpen("passkey");
  }

  async function addPasskey() {
    const name = passkeyName().trim();
    if (await attempt(() => auth.passkey.addPasskey(name ? { name } : {}), t("toast.passkeyAdded")))
      setOpen(null);
  }

  async function createToken() {
    setBusy(true);
    try {
      const { key } = await fetch("/api/tokens", {
        method: "POST",
        body: { name: tokenName(), scopes: scopes() },
      });
      setCreated(key);
      await router.refresh();
    } catch {
      toast.error(t("error.generic"));
    }
    setBusy(false);
  }

  const close = () => setOpen(null);

  return (
    <main class="flex min-h-svh justify-center p-5 sm:items-center sm:py-12">
      <div class="bg-muted shadow-card grid w-full max-w-220 content-start rounded-xl border md:grid-cols-[14rem_1fr]">
        <header class="flex min-w-0 items-center gap-3 p-5 md:flex-col md:items-start md:p-6">
          <Avatar src={user.image} name={user.name} class="size-10 md:size-12" />
          <div class="min-w-0 flex-1 md:w-full">
            <h1 class="truncate text-lg font-bold">{user.name}</h1>
            <p class="text-muted-foreground truncate">{user.email}</p>
          </div>
          <Button
            variant="ghost"
            class="md:-ml-3"
            disabled={signOut.pending()}
            onClick={signOut.run}
          >
            {signOut.pending() ? <Spinner /> : <LogOut />}
            {t("account.signOut")}
          </Button>
        </header>

        <div class="bg-surface shadow-panel -m-px divide-y rounded-xl border px-5 py-2 md:px-8">
          <Section
            title={t("account.passkeys")}
            description={t("account.passkeysHint")}
            action={
              <Button variant="ghost" onClick={openPasskey}>
                <Plus />
                {t("account.addPasskey")}
              </Button>
            }
            empty={t("account.noPasskeys")}
            each={props.passkeys}
          >
            {(passkey) => (
              <Row icon={<KeyRound />} title={passkey.name || "Passkey"}>
                <Button
                  variant="ghost"
                  onClick={() =>
                    confirm({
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
          </Section>

          <Section
            title={t("tokens.title")}
            description={t("tokens.listHint")}
            action={
              <Button variant="ghost" onClick={openToken}>
                <Plus />
                {t("tokens.new")}
              </Button>
            }
            empty={t("tokens.none")}
            each={props.tokens}
          >
            {(token) => (
              <Row
                icon={<KeySquare />}
                title={token.name}
                detail={
                  <>
                    <p class="text-muted-foreground font-mono text-xs">{token.start}…</p>
                    <div class="flex flex-wrap gap-1.5">
                      <For each={token.scopes}>{(scope) => <Tag>{t(`scope.${scope}`)}</Tag>}</For>
                    </div>
                  </>
                }
              >
                <Button
                  variant="ghost"
                  onClick={() =>
                    confirm({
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
          </Section>

          <Show when={props.agents.length}>
            <Section title={t("agents.title")} description={t("agents.hint")} each={props.agents}>
              {(agent) => (
                <Row
                  icon={<Bot />}
                  title={t("agents.since", {
                    date: new Date(agent.createdAt).toLocaleDateString(shared.locale, {
                      dateStyle: "medium",
                      timeZone: "UTC",
                    }),
                  })}
                >
                  <Button
                    variant="ghost"
                    onClick={() =>
                      confirm({
                        title: t("confirm.revokeAgent"),
                        body: t("confirm.revokeAgentBody"),
                        action: t("tokens.revoke"),
                        done: t("toast.agentRevoked"),
                        run: () =>
                          auth.$fetch("/agent/identity/revoke", {
                            method: "POST",
                            body: { id: agent.id },
                          }),
                      })
                    }
                  >
                    {t("tokens.revoke")}
                  </Button>
                </Row>
              )}
            </Section>
          </Show>

          <Show when={props.providers.length}>
            <Section
              title={t("account.methods")}
              description={t("account.methodsHint")}
              each={props.providers}
            >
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
                        <Button variant="outline" disabled={link.pending()} onClick={link.run}>
                          {link.pending() && <Spinner />}
                          {t("account.link")}
                        </Button>
                      }
                    >
                      {(account) => (
                        <>
                          <Tag>{t("account.linked")}</Tag>
                          <Button
                            variant="ghost"
                            disabled={props.accounts.length === 1}
                            onClick={() =>
                              confirm({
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
                        </>
                      )}
                    </Show>
                  </Row>
                );
              }}
            </Section>
          </Show>
        </div>
      </div>

      <Show when={confirmation()}>
        {(current) => (
          <Modal
            role="alertdialog"
            open={open() === "confirm"}
            title={current().title}
            description={current().body}
            onClose={close}
          >
            <div class="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>
                {t("dialog.cancel")}
              </Button>
              <Button
                variant="danger"
                disabled={busy()}
                onClick={async () => {
                  if (await attempt(current().run, current().done)) close();
                }}
              >
                {busy() && <Spinner />}
                {current().action}
              </Button>
            </div>
          </Modal>
        )}
      </Show>

      <Modal
        role="dialog"
        open={open() === "passkey"}
        title={t("account.addPasskey")}
        description={t("passkey.hint")}
        onClose={close}
      >
        <form
          class="grid gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            void addPasskey();
          }}
        >
          <Field
            label={t("passkey.name")}
            value={passkeyName()}
            onInput={(event) => setPasskeyName(event.currentTarget.value)}
            maxLength={60}
          />
          <div class="flex justify-end gap-2">
            <Button variant="ghost" onClick={close}>
              {t("dialog.cancel")}
            </Button>
            <Button variant="primary" type="submit" disabled={busy()}>
              {busy() && <Spinner />}
              {t("passkey.create")}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        role="dialog"
        open={open() === "token"}
        title={t("tokens.new")}
        description={created() ? t("tokens.once") : t("tokens.hint")}
        onClose={close}
      >
        <Show
          when={created()}
          fallback={
            <form
              class="grid gap-6"
              onSubmit={(event) => {
                event.preventDefault();
                void createToken();
              }}
            >
              <Field
                label={t("tokens.name")}
                value={tokenName()}
                onInput={(event) => setTokenName(event.currentTarget.value)}
                maxLength={60}
                required
              />
              <fieldset>
                <legend class="mb-3 font-medium">{t("tokens.scopes")}</legend>
                <div class="grid gap-3 sm:grid-cols-2">
                  <For each={props.scopes}>
                    {(scope) => (
                      <Checkbox
                        label={t(`scope.${scope}`)}
                        checked={scopes().includes(scope)}
                        onChange={(checked) =>
                          setScopes((list) =>
                            checked ? [...list, scope] : list.filter((item) => item !== scope),
                          )
                        }
                      />
                    )}
                  </For>
                </div>
              </fieldset>
              <div class="flex justify-end gap-2">
                <Button variant="ghost" onClick={close}>
                  {t("dialog.cancel")}
                </Button>
                <Button variant="primary" type="submit" disabled={busy() || scopes().length === 0}>
                  {busy() && <Spinner />}
                  {t("tokens.create")}
                </Button>
              </div>
            </form>
          }
        >
          {(key) => (
            <>
              <code
                data-secret
                class="bg-muted rounded-md border px-3 py-2.5 font-mono break-all select-all"
              >
                {key()}
              </code>
              <div class="flex justify-end gap-2">
                <Button variant="outline" disabled={copy.pending()} onClick={copy.run}>
                  {copied() ? <Check /> : <Copy />}
                  {copied() ? t("tokens.copied") : t("tokens.copy")}
                </Button>
                <Button variant="primary" onClick={close}>
                  {t("tokens.done")}
                </Button>
              </div>
            </>
          )}
        </Show>
      </Modal>
      <Toaster />
    </main>
  );
}

const Tag = (props: { children: string }) => (
  <span class="bg-hover text-muted-foreground rounded-sm border px-1.5 py-0.5 text-xs font-medium">
    {props.children}
  </span>
);

function Section<T>(props: {
  title: string;
  description: string;
  action?: JSX.Element;
  empty?: string;
  each: readonly T[];
  children: (item: T) => JSX.Element;
}) {
  return (
    <section class="grid gap-x-8 gap-y-3 py-6 sm:grid-cols-[11rem_1fr]">
      <div class="grid content-start gap-1">
        <h2 class="font-semibold">{props.title}</h2>
        <p class="text-muted-foreground text-xs text-pretty">{props.description}</p>
      </div>
      <div class="grid min-w-0 content-start justify-items-start gap-1">
        <ul class="grid w-full gap-1">
          <For
            each={props.each}
            fallback={<li class="text-muted-foreground px-3 py-1.5">{props.empty}</li>}
          >
            {props.children}
          </For>
        </ul>
        {props.action}
      </div>
    </section>
  );
}

function Row(props: {
  icon: JSX.Element;
  title: string;
  detail?: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <li class="flex gap-2 pl-3">
      <span class="text-muted-foreground flex h-8 items-center [&>svg]:size-4">{props.icon}</span>
      <div class="grid min-w-0 flex-1 gap-1.5 py-1.75">
        <p class="truncate font-medium">{props.title}</p>
        {props.detail}
      </div>
      <div class="flex h-8 shrink-0 items-center gap-1">{props.children}</div>
    </li>
  );
}
