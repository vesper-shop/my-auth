import { mergeProps, splitProps, type ComponentProps } from "solid-js";

type Variant = "primary" | "outline" | "ghost" | "danger";

const SOLID =
  "shadow-solid after:absolute after:inset-0 after:rounded-[inherit] after:bg-linear-to-b after:from-white/10 after:to-transparent hover:after:from-white/20";

const VARIANTS: Record<Variant, string> = {
  primary: `${SOLID} border-primary bg-primary text-primary-foreground`,
  outline: "bg-surface shadow-outline hover:bg-hover",
  ghost: "text-muted-foreground hover:bg-hover hover:text-foreground border-transparent",
  danger: `${SOLID} border-danger bg-danger text-white`,
};

export function Button(props: ComponentProps<"button"> & { variant: Variant }) {
  const [own, rest] = splitProps(mergeProps({ class: "" }, props), ["variant", "class"]);
  return (
    <button
      type="button"
      class={`relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 font-medium whitespace-nowrap transition-[background-color,box-shadow,color] disabled:pointer-events-none disabled:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0 ${VARIANTS[own.variant]} ${own.class}`}
      {...rest}
    />
  );
}
