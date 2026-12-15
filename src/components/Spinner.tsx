import { LoaderCircle } from "lucide-solid";
import { Show, type JSX } from "solid-js";

/** Swaps a button's icon for a spinning loader while its action runs. */
export default function Spinner(props: { when: boolean; icon?: JSX.Element }) {
  return (
    <Show when={props.when} fallback={props.icon}>
      <LoaderCircle class="animate-spin" />
    </Show>
  );
}
