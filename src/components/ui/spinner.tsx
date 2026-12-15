import type { ComponentProps } from "solid-js";
import { splitProps } from "solid-js";
import { LoaderCircle } from "lucide-solid";

import { cx } from "#src/lib/cva.ts";

// Ported from shadcn/ui's spinner, which shadcn-solid's registry does not carry yet.
export type SpinnerProps = ComponentProps<typeof LoaderCircle>;

export const Spinner = (props: SpinnerProps) => {
  const [, rest] = splitProps(props, ["class"]);

  return (
    <LoaderCircle
      role="status"
      aria-label="Loading"
      data-slot="spinner"
      class={cx("size-4 animate-spin", props.class)}
      {...rest}
    />
  );
};
