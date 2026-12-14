import { CircleAlert, CircleCheck } from "lucide-solid";
import { createEffect, For, Show } from "solid-js";
import { dismiss, toasts } from "../client/toast.ts";

export default function Toaster() {
  let layer!: HTMLDivElement;
  createEffect(() => {
    if (layer.matches(":popover-open")) layer.hidePopover();
    if (toasts().length) layer.showPopover();
  });
  return (
    <div
      ref={(element) => (layer = element)}
      data-toasts
      popover="manual"
      role="status"
      aria-live="polite"
    >
      <For each={toasts()}>
        {(item) => (
          <button data-toast data-tone={item.tone} type="button" onClick={() => dismiss(item.id)}>
            <Show when={item.tone === "error"} fallback={<CircleCheck size={16} />}>
              <CircleAlert size={16} />
            </Show>
            {item.text}
          </button>
        )}
      </For>
    </div>
  );
}
