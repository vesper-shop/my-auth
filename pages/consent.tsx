import { useShared } from "@void/solid";
import { toast } from "somoto";
import { createAction } from "#src/client/action.ts";
import { auth } from "#src/client/auth.ts";
import Page from "#src/components/Page.tsx";
import Scopes from "#src/components/Scopes.tsx";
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
    <Page title={t("consent.title")} lede={t("consent.lede", { client: props.client })}>
      <Scopes scopes={props.scopes} />
      <div class="grid grid-cols-2 gap-2">
        <Button variant="outline" disabled={deny.pending()} onClick={deny.run}>
          {deny.pending() && <Spinner />}
          {t("consent.deny")}
        </Button>
        <Button variant="primary" disabled={allow.pending()} onClick={allow.run}>
          {allow.pending() && <Spinner />}
          {t("consent.allow")}
        </Button>
      </div>
    </Page>
  );
}
