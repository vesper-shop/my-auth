import { Check } from "lucide-solid";

export function Checkbox(props: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label class="flex cursor-pointer items-center gap-2">
      <span class="relative flex">
        <input
          type="checkbox"
          class="peer bg-field checked:border-primary checked:bg-primary size-4 cursor-pointer appearance-none rounded-sm border transition-colors"
          checked={props.checked}
          onChange={(event) => props.onChange(event.currentTarget.checked)}
        />
        <Check class="text-primary-foreground pointer-events-none absolute inset-0 hidden size-4 p-0.5 peer-checked:block" />
      </span>
      {props.label}
    </label>
  );
}
