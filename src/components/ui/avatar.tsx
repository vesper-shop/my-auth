import { Show } from "solid-js";

export function Avatar(props: { src: string | null; name: string; class: string }) {
  return (
    <span
      aria-hidden="true"
      class={`bg-hover text-muted-foreground flex shrink-0 items-center justify-center overflow-hidden rounded-full border text-lg font-semibold ${props.class}`}
    >
      <Show when={props.src} fallback={Array.from(props.name).slice(0, 1).join("").toUpperCase()}>
        {(src) => <img src={src()} alt="" referrerPolicy="no-referrer" class="size-full" />}
      </Show>
    </span>
  );
}
