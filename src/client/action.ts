import { createSignal } from "solid-js";

/** Tracks whether an async click handler is still running, so its button can show a spinner. */
export function createAction(run: () => Promise<unknown>) {
  const [pending, setPending] = createSignal(false);
  return {
    pending,
    run: async () => {
      setPending(true);
      try {
        await run();
      } finally {
        setPending(false);
      }
    },
  };
}
