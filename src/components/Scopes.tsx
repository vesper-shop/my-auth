import { useShared } from "@void/solid";
import { Check } from "lucide-solid";
import { For } from "solid-js";
import { translator, type Scope } from "../i18n.ts";
import type { Shared } from "../types.ts";

export default function Scopes(props: { scopes: Scope[] }) {
  const t = translator(useShared<Shared>().locale);
  return (
    <ul class="grid gap-2.5">
      <For each={props.scopes}>
        {(scope) => (
          <li class="flex items-center gap-2.5">
            <Check class="text-muted-foreground size-4 shrink-0" />
            {t(`scope.${scope}`)}
          </li>
        )}
      </For>
    </ul>
  );
}
