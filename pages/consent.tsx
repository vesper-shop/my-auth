import { useShared } from "@void/solid";
import { Check } from "lucide-solid";
import { For } from "solid-js";
import { auth } from "#src/client/auth.ts";
import { toast } from "#src/client/toast.ts";
import Page from "#src/components/Page.tsx";
import { translator } from "#src/i18n.ts";
import type { Shared } from "#src/types.ts";
import type { Props } from "./consent.server.ts";

export default function ConsentPage(props: Props) {
  const t = translator(useShared<Shared>().locale);

  async function answer(accept: boolean) {
    const { error: failure } = await auth.oauth2.consent({ accept });
    if (failure) toast("error", t("consent.failed"));
  }

  return (
    <Page title={t("consent.title")} lede={t("consent.lede", { client: props.client })}>
      <ul data-list>
        <For each={props.scopes}>
          {(scope) => (
            <li>
              <Check size={14} />
              {t(`scope.${scope}`)}
            </li>
          )}
        </For>
      </ul>
      <div data-actions data-row>
        <button data-action type="button" onClick={() => answer(false)}>
          {t("consent.deny")}
        </button>
        <button data-action data-tone="primary" type="button" onClick={() => answer(true)}>
          {t("consent.allow")}
        </button>
      </div>
    </Page>
  );
}
