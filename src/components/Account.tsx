import { useRouter, useShared } from "@void/solid";
import { Check, Copy, KeyRound, KeySquare, LogOut, Plus } from "lucide-solid";
import { children, createSignal, For, Show, type JSX } from "solid-js";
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
import { Brand } from "./Page.tsx";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPortal,
  AlertDialogTitle,
} from "./ui/alert-dialog.tsx";
import { Avatar, AvatarFallback } from "./ui/avatar.tsx";
import { Badge } from "./ui/badge.tsx";
import { Button } from "./ui/button.tsx";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card.tsx";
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
import { Toaster } from "./ui/sonner.tsx";
import { Spinner } from "./ui/spinner.tsx";
import { TextField, TextFieldInput, TextFieldLabel } from "./ui/text-field.tsx";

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

  const onOpenChange = (next: boolean) => next || setOpen(null);
  const initials = () =>
    user.name
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <div class="min-h-svh">
      <header class="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10 border-b backdrop-blur">
        <div class="mx-auto flex h-14 max-w-2xl items-center justify-between px-6">
          <Brand />
          <Button variant="ghost" size="sm" disabled={signOut.pending()} onClick={signOut.run}>
            {signOut.pending() ? <Spinner /> : <LogOut />}
            {t("account.signOut")}
          </Button>
        </div>
      </header>

      <main class="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-10">
        <div class="flex items-center gap-4">
          <Avatar class="size-12">
            <AvatarFallback class="font-medium">{initials()}</AvatarFallback>
          </Avatar>
          <div class="min-w-0">
            <h1 class="truncate text-2xl font-semibold tracking-tight">{user.name}</h1>
            <p class="text-muted-foreground truncate text-sm">{user.email}</p>
          </div>
        </div>

        <Section
          title={t("account.passkeys")}
          description={t("account.passkeysHint")}
          action={
            <Button variant="outline" size="sm" onClick={openPasskey}>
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
                size="sm"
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
            <Button variant="outline" size="sm" onClick={openToken}>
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
                  <span class="text-muted-foreground font-mono text-xs">{token.start}…</span>
                  <For each={token.scopes}>
                    {(scope) => <Badge variant="secondary">{t(`scope.${scope}`)}</Badge>}
                  </For>
                </>
              }
            >
              <Button
                variant="ghost"
                size="sm"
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
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={link.pending()}
                        onClick={link.run}
                      >
                        {link.pending() && <Spinner />}
                        {t("account.link")}
                      </Button>
                    }
                  >
                    {(account) => (
                      <>
                        <Badge variant="secondary">{t("account.linked")}</Badge>
                        <Button
                          variant="ghost"
                          size="sm"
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
      </main>

      <AlertDialog open={open() === "confirm"} onOpenChange={onOpenChange}>
        <AlertDialogPortal>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirmation()?.title}</AlertDialogTitle>
              <AlertDialogDescription>{confirmation()?.body}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel aria-label={t("dialog.cancel")}>
                {t("dialog.cancel")}
              </AlertDialogCancel>
              <Button
                variant="destructive"
                disabled={busy()}
                onClick={async () => {
                  const current = confirmation();
                  if (current && (await attempt(current.run, current.done))) setOpen(null);
                }}
              >
                {busy() && <Spinner />}
                {confirmation()?.action}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogPortal>
      </AlertDialog>

      <Dialog open={open() === "passkey"} onOpenChange={onOpenChange}>
        <DialogPortal>
          <DialogContent class="sm:max-w-md">
            <form
              class="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void addPasskey();
              }}
            >
              <DialogHeader>
                <DialogTitle>{t("account.addPasskey")}</DialogTitle>
                <DialogDescription>{t("passkey.hint")}</DialogDescription>
              </DialogHeader>
              <TextField value={passkeyName()} onChange={setPasskeyName}>
                <TextFieldLabel>{t("passkey.name")}</TextFieldLabel>
                <TextFieldInput maxLength={60} />
              </TextField>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(null)}>
                  {t("dialog.cancel")}
                </Button>
                <Button type="submit" disabled={busy()}>
                  {busy() && <Spinner />}
                  {t("passkey.create")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </DialogPortal>
      </Dialog>

      <Dialog open={open() === "token"} onOpenChange={onOpenChange}>
        <DialogPortal>
          <DialogContent class="sm:max-w-md">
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
                  <DialogHeader>
                    <DialogTitle>{t("tokens.new")}</DialogTitle>
                    <DialogDescription>{t("tokens.hint")}</DialogDescription>
                  </DialogHeader>
                  <TextField required value={tokenName()} onChange={setTokenName}>
                    <TextFieldLabel>{t("tokens.name")}</TextFieldLabel>
                    <TextFieldInput maxLength={60} />
                  </TextField>
                  <fieldset class="grid gap-3">
                    <legend class="mb-3 text-sm leading-none font-medium">
                      {t("tokens.scopes")}
                    </legend>
                    <div class="grid gap-3 sm:grid-cols-2">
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
                    </div>
                  </fieldset>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(null)}>
                      {t("dialog.cancel")}
                    </Button>
                    <Button type="submit" disabled={busy() || scopes().length === 0}>
                      {busy() && <Spinner />}
                      {t("tokens.create")}
                    </Button>
                  </DialogFooter>
                </form>
              }
            >
              {(key) => (
                <div class="grid gap-4">
                  <DialogHeader>
                    <DialogTitle>{t("tokens.new")}</DialogTitle>
                    <DialogDescription>{t("tokens.once")}</DialogDescription>
                  </DialogHeader>
                  <code
                    data-secret
                    class="bg-muted rounded-md px-3 py-2.5 font-mono text-sm break-all select-all"
                  >
                    {key()}
                  </code>
                  <DialogFooter>
                    <Button variant="outline" disabled={copy.pending()} onClick={copy.run}>
                      {copied() ? <Check /> : <Copy />}
                      {copied() ? t("tokens.copied") : t("tokens.copy")}
                    </Button>
                    <Button onClick={() => setOpen(null)}>{t("tokens.done")}</Button>
                  </DialogFooter>
                </div>
              )}
            </Show>
          </DialogContent>
        </DialogPortal>
      </Dialog>
      <Toaster position="bottom-right" />
    </div>
  );
}

/** A settings card: a titled list of rows with an optional action in its header. */
function Section<T>(props: {
  title: string;
  description: string;
  action?: JSX.Element;
  empty?: string;
  each: readonly T[];
  children: (item: T) => JSX.Element;
}) {
  const action = children(() => props.action);
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{props.title}</h2>
        </CardTitle>
        <CardDescription>{props.description}</CardDescription>
        <Show when={action()}>
          <CardAction>{action()}</CardAction>
        </Show>
      </CardHeader>
      <CardContent>
        <ul class="divide-y">
          <For
            each={props.each}
            fallback={<li class="text-muted-foreground text-sm">{props.empty}</li>}
          >
            {props.children}
          </For>
        </ul>
      </CardContent>
    </Card>
  );
}

function Row(props: {
  icon: JSX.Element;
  title: string;
  detail?: JSX.Element;
  children: JSX.Element;
}) {
  const detail = children(() => props.detail);
  return (
    <li class="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span class="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md [&>svg]:size-4">
        {props.icon}
      </span>
      <div class="grid min-w-0 flex-1 gap-1.5">
        <p class="truncate text-sm leading-none font-medium">{props.title}</p>
        <Show when={detail()}>
          <div class="flex flex-wrap items-center gap-1.5">{detail()}</div>
        </Show>
      </div>
      <div class="flex shrink-0 items-center gap-2">{props.children}</div>
    </li>
  );
}
