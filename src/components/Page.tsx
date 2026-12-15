import { useShared } from "@void/solid";
import { Show, type JSX } from "solid-js";
import { translator } from "../i18n.ts";
import type { Shared } from "../types.ts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card.tsx";
import { Toaster } from "./ui/sonner.tsx";

export default function Page(props: { title: string; lede?: JSX.Element; children: JSX.Element }) {
  const t = translator(useShared<Shared>().locale);
  return (
    <main class="bg-muted dark:bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      <header class="flex items-center gap-2 font-medium">
        <img
          src="/avatar.png"
          alt=""
          width="24"
          height="24"
          class="size-6 rounded-md object-cover"
        />
        {t("brand")}
      </header>
      <Card class="w-full max-w-sm">
        <CardHeader class="text-center">
          <CardTitle>
            <h1 class="text-xl text-balance">{props.title}</h1>
          </CardTitle>
          <Show when={props.lede}>
            <CardDescription class="break-words text-pretty">{props.lede}</CardDescription>
          </Show>
        </CardHeader>
        <CardContent class="flex flex-col gap-6">{props.children}</CardContent>
      </Card>
      <Toaster position="bottom-right" />
    </main>
  );
}
