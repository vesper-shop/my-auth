import { useRouter, useShared } from "@void/solid";
import { Check, Copy, KeyRound, KeySquare, LogOut, Plus } from "lucide-solid";
import { createSignal, For, Show } from "solid-js";
import { fetch } from "void/client";
import { auth } from "../client/auth.ts";
import { failureKey } from "../client/errors.ts";
import { toast } from "../client/toast.ts";
import { translator } from "../i18n.ts";
import type { Provider } from "../server/providers.ts";
import type { Shared } from "../types.ts";
import BrandIcon, { BRANDS } from "./BrandIcon.tsx";
import Dialog from "./Dialog.tsx";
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
  tokens: { id: string; name: string; start: string; resources: string[] }[];
  resources: Record<string, string[]>;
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
  const [resource, setResource] = createSignal(Object.keys(props.resources)[0]!);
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

  function close() {
    setConfirmation(null);
    setAddingPasskey(false);
    setAddingToken(false);
    setCreated("");
    setCopied(false);
  }

  const confirm = (next: Confirmation) => setConfirmation(next);

  return (
    <Page title={user.name} lede={user.email}>
      <div data-group>
        <h2>{t("account.passkeys")}</h2>
        <ul data-list>
          <For each={props.passkeys} fallback={<li data-empty>{t("account.noPasskeys")}</li>}>
            {(passkey) => (
              <li>
                <KeyRound size={15} />
                <span>{passkey.name || "Passkey"}</span>
                <button
                  data-link
                  type="button"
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
                </button>
              </li>
            )}
          </For>
        </ul>
        <button data-action type="button" onClick={() => setAddingPasskey(true)}>
          <Plus size={16} />
          {t("account.addPasskey")}
        </button>
      </div>
      <div data-group>
        <h2>{t("tokens.title")}</h2>
        <ul data-list>
          <For each={props.tokens} fallback={<li data-empty>{t("tokens.none")}</li>}>
            {(token) => (
              <li>
                <KeySquare size={15} />
                <span>
                  {token.name}
                  <small>
                    {token.start}… · {token.resources.map((item) => new URL(item).host).join(", ")}
                  </small>
                </span>
                <button
                  data-link
                  type="button"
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
                </button>
              </li>
            )}
          </For>
        </ul>
        <button data-action type="button" onClick={() => setAddingToken(true)}>
          <Plus size={16} />
          {t("tokens.new")}
        </button>
      </div>
      <Show when={props.providers.length}>
        <div data-group>
          <h2>{t("account.methods")}</h2>
          <ul data-list>
            <For each={props.providers}>
              {(provider) => {
                const linked = () => props.accounts.find((item) => item.providerId === provider);
                return (
                  <li>
                    <BrandIcon brand={provider} />
                    <span>{BRANDS[provider].title}</span>
                    <Show
                      when={linked()}
                      fallback={
                        <button
                          data-link
                          type="button"
                          onClick={async () => {
                            const { error: failure } = await auth.linkSocial({
                              provider,
                              callbackURL: "/",
                            });
                            if (failure) toast("error", t(failureKey(failure)));
                          }}
                        >
                          {t("account.link")}
                        </button>
                      }
                    >
                      {(account) => (
                        <button
                          data-link
                          type="button"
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
                        </button>
                      )}
                    </Show>
                  </li>
                );
              }}
            </For>
          </ul>
        </div>
      </Show>
      <button
        data-action
        type="button"
        onClick={async () => {
          await auth.signOut();
          window.location.assign("/");
        }}
      >
        <LogOut size={16} />
        {t("account.signOut")}
      </button>

      <Dialog open={confirmation() !== null} title={confirmation()?.title ?? ""} onClose={close}>
        <p>{confirmation()?.body}</p>
        <div data-actions data-row>
          <button data-action type="button" onClick={close}>
            {t("dialog.cancel")}
          </button>
          <button
            data-action
            data-tone="destructive"
            type="button"
            disabled={busy()}
            onClick={async () => {
              const current = confirmation();
              if (current && (await attempt(current.run, current.done))) close();
            }}
          >
            {confirmation()?.action}
          </button>
        </div>
      </Dialog>

      <Dialog open={addingPasskey()} title={t("account.addPasskey")} onClose={close}>
        <form
          data-stack
          onSubmit={async (event) => {
            event.preventDefault();
            const name = passkeyName().trim();
            if (
              await attempt(
                () => auth.passkey.addPasskey(name ? { name } : {}),
                t("toast.passkeyAdded"),
              )
            ) {
              setPasskeyName("");
              close();
            }
          }}
        >
          <p>{t("passkey.hint")}</p>
          <input
            data-input
            maxLength={60}
            placeholder={t("passkey.name")}
            aria-label={t("passkey.name")}
            value={passkeyName()}
            onInput={(event) => setPasskeyName(event.currentTarget.value)}
          />
          <div data-actions data-row>
            <button data-action type="button" onClick={close}>
              {t("dialog.cancel")}
            </button>
            <button data-action data-tone="primary" type="submit" disabled={busy()}>
              {t("passkey.create")}
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog open={addingToken()} title={t("tokens.new")} onClose={close}>
        <Show
          when={created()}
          fallback={
            <form
              data-stack
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                try {
                  const { key } = await fetch("/api/tokens", {
                    method: "POST",
                    body: {
                      name: tokenName(),
                      resource: resource(),
                      scopes: props.resources[resource()]!,
                    },
                  });
                  setCreated(key);
                  setTokenName("");
                  await router.refresh();
                } catch {
                  toast("error", t("error.generic"));
                }
                setBusy(false);
              }}
            >
              <p>{t("tokens.hint")}</p>
              <input
                data-input
                required
                maxLength={60}
                placeholder={t("tokens.name")}
                aria-label={t("tokens.name")}
                value={tokenName()}
                onInput={(event) => setTokenName(event.currentTarget.value)}
              />
              <select
                data-input
                aria-label={t("tokens.resource")}
                value={resource()}
                onChange={(event) => setResource(event.currentTarget.value)}
              >
                <For each={Object.keys(props.resources)}>
                  {(item) => <option value={item}>{new URL(item).host}</option>}
                </For>
              </select>
              <div data-actions data-row>
                <button data-action type="button" onClick={close}>
                  {t("dialog.cancel")}
                </button>
                <button data-action data-tone="primary" type="submit" disabled={busy()}>
                  {t("tokens.create")}
                </button>
              </div>
            </form>
          }
        >
          {(key) => (
            <div data-stack>
              <p>{t("tokens.once")}</p>
              <code data-secret>{key()}</code>
              <div data-actions data-row>
                <button
                  data-action
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(key());
                    setCopied(true);
                    toast("success", t("tokens.copied"));
                  }}
                >
                  <Show when={copied()} fallback={<Copy size={16} />}>
                    <Check size={16} />
                  </Show>
                  {copied() ? t("tokens.copied") : t("tokens.copy")}
                </button>
                <button data-action data-tone="primary" type="button" onClick={close}>
                  {t("tokens.done")}
                </button>
              </div>
            </div>
          )}
        </Show>
      </Dialog>
    </Page>
  );
}
