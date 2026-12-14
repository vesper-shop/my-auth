import { useShared } from "@void/solid";
import { Show, type JSX } from "solid-js";
import { translator } from "../i18n.ts";
import type { Shared } from "../types.ts";
import Toaster from "./Toaster.tsx";

export default function Page(props: { title: string; lede?: JSX.Element; children: JSX.Element }) {
  const t = translator(useShared<Shared>().locale);
  return (
    <main data-auth>
      <header>
        <img src="/avatar.png" alt="" width="24" height="24" />
        {t("brand")}
      </header>
      <section data-card>
        <hgroup>
          <h1>{props.title}</h1>
          <Show when={props.lede}>
            <p>{props.lede}</p>
          </Show>
        </hgroup>
        {props.children}
      </section>
      <Toaster />
    </main>
  );
}
