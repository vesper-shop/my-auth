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
  next: string;
}) {
  const t = translator(useShared<Shared>().locale);
  const providers = () => props.providers.filter((provider) => provider !== props.linking);

  const passkey = createAction(async () => {
    const { error: failure } = await auth.signIn.passkey();
    if (failure) return toast.error(t(failureKey(failure)));
    if (!new URLSearchParams(window.location.search).has("client_id"))
      window.location.assign(props.next);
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
        <div class="grid auto-cols-fr grid-flow-col gap-2">
          <For each={providers()}>
            {(provider) => {
              const social = createAction(async () => {
                const { error: failure } = await auth.signIn.social({
                  provider,
                  callbackURL: props.next,
                  errorCallbackURL: `/?attempt=${provider}`,
                });
                if (failure) toast.error(t("signIn.failed"));
              });
              return (
                <Button
                  variant="outline"
                  aria-label={t("signIn.with", { provider: BRANDS[provider].title })}
                  disabled={social.pending()}
                  onClick={social.run}
                >
                  {social.pending() ? <Spinner /> : <BrandIcon brand={provider} />}
                  {BRANDS[provider].title}
                </Button>
              );
            }}
          </For>
        </div>
        <div class="text-muted-foreground flex items-center gap-4 before:flex-1 before:border-t after:flex-1 after:border-t">
          {t("signIn.or")}
        </div>
      </Show>
      <Button variant="primary" disabled={passkey.pending()} onClick={passkey.run}>
        {passkey.pending() ? <Spinner /> : <KeyRound />}
        {t("signIn.passkey")}
      </Button>
    </Page>
  );
}
