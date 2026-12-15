import { useShared } from "@void/solid";
import { Check } from "lucide-solid";
import { For } from "solid-js";
import { toast } from "somoto";
import { createAction } from "#src/client/action.ts";
import { auth } from "#src/client/auth.ts";
import Page from "#src/components/Page.tsx";
import { Button } from "#src/components/ui/button.tsx";
import { Spinner } from "#src/components/ui/spinner.tsx";
import { translator } from "#src/i18n.ts";
import type { Shared } from "#src/types.ts";
import type { Props } from "./consent.server.ts";

export default function ConsentPage(props: Props) {
  const t = translator(useShared<Shared>().locale);

  const answer = (accept: boolean) =>
    createAction(async () => {
      const { error: failure } = await auth.oauth2.consent({ accept });
      if (failure) toast.error(t("consent.failed"));
    });
  const deny = answer(false);
  const allow = answer(true);

  return (
    <Page
      title={t("consent.title")}
      lede={t("consent.lede", { client: props.client })}
      footer={
        <>
          <Button variant="outline" disabled={deny.pending()} onClick={deny.run}>
            {deny.pending() && <Spinner />}
            {t("consent.deny")}
          </Button>
          <Button disabled={allow.pending()} onClick={allow.run}>
            {allow.pending() && <Spinner />}
            {t("consent.allow")}
          </Button>
        </>
      }
    >
      <ul class="grid gap-3 text-sm">
        <For each={props.scopes}>
          {(scope) => (
            <li class="flex items-center gap-3">
              <Check class="text-muted-foreground size-4 shrink-0" />
              {t(`scope.${scope}`)}
            </li>
          )}
        </For>
      </ul>
    </Page>
  );
}
