import { useShared } from "@void/solid";
import { KeyRound } from "lucide-solid";
import { For, Show } from "solid-js";
import { toast } from "somoto";
import { createAction } from "../client/action.ts";
import { auth } from "../client/auth.ts";
import { failureKey } from "../client/errors.ts";
import { translator } from "../i18n.ts";
import type { Provider } from "../server/providers.ts";
import type { Shared } from "../types.ts";
import BrandIcon, { BRANDS } from "./BrandIcon.tsx";
import Page from "./Page.tsx";
import { Button } from "./ui/button.tsx";
import { Spinner } from "./ui/spinner.tsx";

export default function SignIn(props: {
  providers: Provider[];
  client: string | null;
  linking: Provider | null;
}) {
  const t = translator(useShared<Shared>().locale);
  const providers = () => props.providers.filter((provider) => provider !== props.linking);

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
      <Show when={providers().length}>
        <div class="grid gap-3">
          <For each={providers()}>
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
                <Button
                  variant="outline"
                  class="w-full"
                  disabled={social.pending()}
                  onClick={social.run}
                >
                  {social.pending() ? <Spinner /> : <BrandIcon brand={provider} />}
                  {t("signIn.with", { provider: BRANDS[provider].title })}
                </Button>
              );
            }}
          </For>
        </div>
        <div class="after:border-border relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t">
          <span class="bg-card text-muted-foreground relative z-10 px-2">{t("signIn.or")}</span>
        </div>
      </Show>
      <Button class="w-full" disabled={passkey.pending()} onClick={passkey.run}>
        {passkey.pending() ? <Spinner /> : <KeyRound />}
        {t("signIn.passkey")}
      </Button>
    </Page>
  );
}
