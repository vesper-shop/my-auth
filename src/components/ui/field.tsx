import { mergeProps, splitProps, type ComponentProps } from "solid-js";

export function Field(props: ComponentProps<"input"> & { label: string }) {
  const [own, rest] = splitProps(mergeProps({ class: "" }, props), ["label", "class"]);
  return (
    <label class="grid gap-2 font-medium">
      {own.label}
      <input
        class={`bg-field shadow-outline focus-visible:border-muted-foreground h-9 w-full rounded-md border px-3 text-base font-normal transition-[border-color,box-shadow] sm:text-sm ${own.class}`}
        {...rest}
      />
    </label>
  );
}
