import { For, Show, type JSX } from "solid-js";

export function Section(props: { title: string; children: JSX.Element }) {
  return (
    <section data-group>
      <h2>{props.title}</h2>
      {props.children}
    </section>
  );
}

export function List<T>(props: {
  each: readonly T[];
  empty?: string;
  children: (item: T) => JSX.Element;
}) {
  return (
    <ul data-list>
      <For
        each={props.each}
        fallback={<Show when={props.empty}>{(empty) => <li data-empty>{empty()}</li>}</Show>}
      >
        {props.children}
      </For>
    </ul>
  );
}

export function Row(props: {
  icon: JSX.Element;
  title: string;
  detail?: string;
  children?: JSX.Element;
}) {
  return (
    <li>
      {props.icon}
      <span>
        {props.title}
        <Show when={props.detail}>{(detail) => <small>{detail()}</small>}</Show>
      </span>
      {props.children}
    </li>
  );
}
