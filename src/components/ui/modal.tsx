import type { JSX } from "solid-js";
// Named parts, not the `Dialog` object, which would bring every part into the bundle.
import { Content, Description, Overlay, Portal, Root, Title } from "@kobalte/core/dialog";

export function Modal(props: {
  role: "dialog" | "alertdialog";
  open: boolean;
  title: string;
  description: string;
  onClose: () => void;
  children: JSX.Element;
}) {
  return (
    <Root
      open={props.open}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <Portal>
        <Overlay class="data-[closed]:animate-fade-out data-[expanded]:animate-fade-in fixed inset-0 z-10 bg-black/30 backdrop-blur-[2px]" />
        <Content
          role={props.role}
          class="bg-surface shadow-card data-[closed]:animate-pop-out data-[expanded]:animate-pop-in fixed top-1/2 left-1/2 z-10 grid w-[calc(100%-2rem)] max-w-100 -translate-1/2 gap-6 rounded-xl border p-6"
        >
          <div class="grid gap-1">
            <Title class="text-lg font-bold">{props.title}</Title>
            <Description class="text-muted-foreground break-words">{props.description}</Description>
          </div>
          {props.children}
        </Content>
      </Portal>
    </Root>
  );
}
