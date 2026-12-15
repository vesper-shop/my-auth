import { useShared } from "@void/solid";
import { Check } from "lucide-solid";
import { toast } from "somoto";
import { createAction } from "#src/client/action.ts";
import { auth } from "#src/client/auth.ts";
import { List } from "#src/components/List.tsx";
import Page from "#src/components/Page.tsx";
import Spinner from "#src/components/Spinner.tsx";
import { Button } from "#src/components/ui/button.tsx";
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
    <Page title={t("consent.title")} lede={t("consent.lede", { client: props.client })}>
      <List each={props.scopes}>
        {(scope) => (
          <li class="flex min-h-12 items-center gap-3 px-3.5 text-sm">
            <Check class="text-muted-foreground size-3.5 shrink-0" />
            {t(`scope.${scope}`)}
          </li>
        )}
      </List>
      <div class="grid grid-cols-2 gap-3">
        <Button variant="outline" disabled={deny.pending()} onClick={deny.run}>
          <Spinner when={deny.pending()} />
          {t("consent.deny")}
        </Button>
        <Button disabled={allow.pending()} onClick={allow.run}>
          <Spinner when={allow.pending()} />
          {t("consent.allow")}
        </Button>
      </div>
    </Page>
  );
}
