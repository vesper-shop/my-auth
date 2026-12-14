import { useShared } from "@void/solid";
import { KeyRound } from "lucide-solid";
import { For } from "solid-js";
import { auth } from "../client/auth.ts";
import { failureKey } from "../client/errors.ts";
import { toast } from "../client/toast.ts";
import { translator } from "../i18n.ts";
import type { Provider } from "../server/providers.ts";
import type { Shared } from "../types.ts";
import BrandIcon, { BRANDS } from "./BrandIcon.tsx";
import Page from "./Page.tsx";

export default function SignIn(props: {
  providers: Provider[];
  client: string | null;
  linking: Provider | null;
}) {
  const t = translator(useShared<Shared>().locale);

  async function social(provider: Provider) {
    const { error: failure } = await auth.signIn.social({
      provider,
      callbackURL: "/",
      errorCallbackURL: `/?attempt=${provider}`,
    });
    if (failure) toast("error", t("signIn.failed"));
  }

  async function passkey() {
    const { error: failure } = await auth.signIn.passkey();
    if (failure) return toast("error", t(failureKey(failure)));
    if (!new URLSearchParams(window.location.search).has("client_id")) window.location.assign("/");
  }

  return (
    <Page
      title={props.client ? t("signIn.continueTo", { client: props.client }) : t("signIn.title")}
      lede={
        props.linking
          ? t("signIn.exists", { provider: BRANDS[props.linking].title })
          : t("signIn.lede")
      }
    >
      <div data-actions>
        <For each={props.providers.filter((provider) => provider !== props.linking)}>
          {(provider) => (
            <button data-action type="button" onClick={() => social(provider)}>
              <BrandIcon brand={provider} />
              {t("signIn.with", { provider: BRANDS[provider].title })}
            </button>
          )}
        </For>
        <button data-action data-tone="primary" type="button" onClick={passkey}>
          <KeyRound size={16} />
          {t("signIn.passkey")}
        </button>
      </div>
    </Page>
  );
}
