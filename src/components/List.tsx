import { For, Show, type JSX } from "solid-js";

export function Section(props: { title: string; children: JSX.Element }) {
  return (
    <section class="grid gap-3">
      <h2 class="text-sm font-medium">{props.title}</h2>
      {props.children}
    </section>
  );
}

export function List<T>(props: {
  each: readonly T[];
  empty?: string;
  children: (item: T) => JSX.Element;
}) {
  return (
    <ul class="divide-border grid divide-y rounded-lg border">
      <For
        each={props.each}
        fallback={
          <Show when={props.empty}>
            {(empty) => (
              <li class="text-muted-foreground flex min-h-12 items-center px-3.5 text-sm">
                {empty()}
              </li>
            )}
          </Show>
        }
      >
        {props.children}
      </For>
    </ul>
  );
}

export function Row(props: {
  icon: JSX.Element;
  title: string;
  detail?: string;
  children?: JSX.Element;
}) {
  return (
    <li class="flex min-h-12 items-center gap-3 py-2 pr-2 pl-3.5 text-sm [&>svg]:text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0">
      {props.icon}
      <span class="min-w-0 flex-1 break-words">
        {props.title}
        <Show when={props.detail}>
          {(detail) => (
            <small class="text-muted-foreground block text-[0.8125rem]">{detail()}</small>
          )}
        </Show>
      </span>
      {props.children}
    </li>
  );
}
