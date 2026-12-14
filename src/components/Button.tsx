import { LoaderCircle } from "lucide-solid";
import { createSignal, Show, type JSX } from "solid-js";

export default function Button(props: {
  tone?: "primary" | "destructive" | "link";
  type?: "button" | "submit";
  disabled?: boolean;
  loading?: boolean;
  label?: string;
  icon?: JSX.Element;
  onClick?: () => void;
  action?: () => Promise<void>;
  children: JSX.Element;
}) {
  const [pending, setPending] = createSignal(false);
  const busy = () => pending() || Boolean(props.loading);
  return (
    <button
      data-action={props.tone === "link" ? null : ""}
      data-link={props.tone === "link" ? "" : null}
      data-tone={props.tone === "link" ? null : props.tone}
      data-loading={busy() ? "" : null}
      type={props.type || "button"}
      aria-label={props.label}
      aria-busy={busy()}
      disabled={props.disabled || busy()}
      onClick={async () => {
        if (props.onClick) props.onClick();
        if (!props.action) return;
        setPending(true);
        try {
          await props.action();
        } finally {
          setPending(false);
        }
      }}
    >
      <Show when={busy()} fallback={props.icon}>
        <LoaderCircle size={16} data-spin />
      </Show>
      {props.children}
    </button>
  );
}
