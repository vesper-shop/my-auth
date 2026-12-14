import { useRouter, useShared } from "@void/solid";
import { KeyRound, KeySquare, LogOut, Plus } from "lucide-solid";
import { createSignal, For, Show } from "solid-js";
import { fetch } from "void/client";
import { auth } from "../client/auth.ts";
import { translator } from "../i18n.ts";
import type { Provider } from "../server/providers.ts";
import type { Shared } from "../types.ts";
import BrandIcon, { BRANDS } from "./BrandIcon.tsx";
import Page from "./Page.tsx";

type Failure = { message?: string | undefined; statusText: string } | null;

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
  const [error, setError] = createSignal("");
  const [created, setCreated] = createSignal("");
  const [tokenName, setTokenName] = createSignal("");
  const [resource, setResource] = createSignal(Object.keys(props.resources)[0]!);
  const user = shared.user!;

  async function task(run: () => Promise<{ error: Failure }>) {
    setError("");
    const { error: failure } = await run();
    if (failure) return setError(failure.message || failure.statusText);
    await router.refresh();
  }

  return (
    <Page title={user.name} lede={user.email} error={error()}>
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
                  onClick={() => task(() => auth.passkey.deletePasskey({ id: passkey.id }))}
                >
                  {t("account.remove")}
                </button>
              </li>
            )}
          </For>
        </ul>
        <button data-action type="button" onClick={() => task(() => auth.passkey.addPasskey())}>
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
                    {token.start}… ·{" "}
                    {token.resources.map((resource) => new URL(resource).host).join(", ")}
                  </small>
                </span>
                <button
                  data-link
                  type="button"
                  onClick={() => task(() => auth.apiKey.delete({ keyId: token.id }))}
                >
                  {t("tokens.revoke")}
                </button>
              </li>
            )}
          </For>
        </ul>
        <Show when={created()}>
          <p data-note>
            {t("tokens.once")} <code>{created()}</code>
          </p>
        </Show>
        <form
          data-form
          onSubmit={async (event) => {
            event.preventDefault();
            setError("");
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
            } catch (failure) {
              setError(failure instanceof Error ? failure.message : String(failure));
            }
          }}
        >
          <input
            required
            maxLength={60}
            placeholder={t("tokens.name")}
            value={tokenName()}
            onInput={(event) => setTokenName(event.currentTarget.value)}
          />
          <select
            aria-label={t("tokens.resource")}
            value={resource()}
            onChange={(event) => setResource(event.currentTarget.value)}
          >
            <For each={Object.keys(props.resources)}>
              {(resource) => <option value={resource}>{new URL(resource).host}</option>}
            </For>
          </select>
          <button data-action type="submit">
            <Plus size={16} />
            {t("tokens.create")}
          </button>
        </form>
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
                          onClick={() =>
                            task(() => auth.linkSocial({ provider, callbackURL: "/" }))
                          }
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
                            task(() => auth.unlinkAccount({ accountId: account().id }))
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
    </Page>
  );
}
