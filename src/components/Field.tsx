import { ChevronDown } from "lucide-solid";
import { For } from "solid-js";

export function Input(props: {
  label: string;
  value: string;
  required?: boolean;
  onInput: (value: string) => void;
}) {
  return (
    <input
      data-input
      maxLength={60}
      required={props.required}
      placeholder={props.label}
      aria-label={props.label}
      value={props.value}
      onInput={(event) => props.onInput(event.currentTarget.value)}
    />
  );
}

export function Select(props: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <span data-select>
      <select
        data-input
        aria-label={props.label}
        value={props.value}
        onChange={(event) => props.onChange(event.currentTarget.value)}
      >
        <For each={props.options}>
          {(option) => <option value={option.value}>{option.label}</option>}
        </For>
      </select>
      <ChevronDown size={16} aria-hidden="true" />
    </span>
  );
}
