import { Toaster as Somoto } from "somoto";

export const Toaster = () => (
  <Somoto
    theme="system"
    position="bottom-right"
    style={{
      "--normal-bg": "var(--color-surface)",
      "--normal-text": "var(--color-foreground)",
      "--normal-border": "var(--color-line)",
      "--border-radius": "var(--radius-lg)",
    }}
  />
);
