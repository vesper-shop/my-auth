import { useRouter, useShared } from "@void/solid";
import { KeyRound, LogOut, Plus } from "lucide-solid";
import { createSignal, For, Show } from "solid-js";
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
}) {
  const shared = useShared<Shared>();
  const router = useRouter();
  const t = translator(shared.locale);
  const [error, setError] = createSignal("");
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
