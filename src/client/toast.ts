import { createSignal } from "solid-js";

interface Toast {
  id: number;
  tone: "success" | "error";
  text: string;
}

const [toasts, setToasts] = createSignal<Toast[]>([]);
let last = 0;

export { toasts };

export const dismiss = (id: number) => setToasts((list) => list.filter((item) => item.id !== id));

export function toast(tone: Toast["tone"], text: string) {
  const id = ++last;
  setToasts((list) => [...list, { id, tone, text }]);
  window.setTimeout(() => dismiss(id), 4000);
}
