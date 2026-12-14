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

export function Checks<T extends string>(props: {
  label: string;
  value: T[];
  options: { value: T; label: string }[];
  onChange: (value: T[]) => void;
}) {
  return (
    <fieldset data-checks>
      <legend>{props.label}</legend>
      <For each={props.options}>
        {(option) => (
          <label>
            <input
              type="checkbox"
              checked={props.value.includes(option.value)}
              onChange={(event) =>
                props.onChange(
                  event.currentTarget.checked
                    ? [...props.value, option.value]
                    : props.value.filter((value) => value !== option.value),
                )
              }
            />
            {option.label}
          </label>
        )}
      </For>
    </fieldset>
  );
}
