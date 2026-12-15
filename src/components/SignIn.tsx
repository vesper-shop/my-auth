import { useShared } from "@void/solid";
import { KeyRound } from "lucide-solid";
import { For } from "solid-js";
import { toast } from "somoto";
import { createAction } from "../client/action.ts";
import { auth } from "../client/auth.ts";
import { failureKey } from "../client/errors.ts";
import { translator } from "../i18n.ts";
import type { Provider } from "../server/providers.ts";
import type { Shared } from "../types.ts";
import BrandIcon, { BRANDS } from "./BrandIcon.tsx";
import Page from "./Page.tsx";
import Spinner from "./Spinner.tsx";
import { Button } from "./ui/button.tsx";

export default function SignIn(props: {
  providers: Provider[];
  client: string | null;
  linking: Provider | null;
}) {
  const t = translator(useShared<Shared>().locale);

  const passkey = createAction(async () => {
    const { error: failure } = await auth.signIn.passkey();
    if (failure) return toast.error(t(failureKey(failure)));
    if (!new URLSearchParams(window.location.search).has("client_id")) window.location.assign("/");
  });

  return (
    <Page
      title={props.client ? t("signIn.continueTo", { client: props.client }) : t("signIn.title")}
      lede={
        props.linking
          ? t("signIn.exists", { provider: BRANDS[props.linking].title })
          : t("signIn.lede")
      }
    >
      <div class="grid gap-3">
        <For each={props.providers.filter((provider) => provider !== props.linking)}>
          {(provider) => {
            const social = createAction(async () => {
              const { error: failure } = await auth.signIn.social({
                provider,
                callbackURL: "/",
                errorCallbackURL: `/?attempt=${provider}`,
              });
              if (failure) toast.error(t("signIn.failed"));
            });
            return (
              <Button variant="outline" disabled={social.pending()} onClick={social.run}>
                <Spinner when={social.pending()} icon={<BrandIcon brand={provider} />} />
                {t("signIn.with", { provider: BRANDS[provider].title })}
              </Button>
            );
          }}
        </For>
        <Button disabled={passkey.pending()} onClick={passkey.run}>
          <Spinner when={passkey.pending()} icon={<KeyRound />} />
          {t("signIn.passkey")}
        </Button>
      </div>
    </Page>
  );
}
