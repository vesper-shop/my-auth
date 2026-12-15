import { useShared } from "@void/solid";
import { children, Show, type JSX } from "solid-js";
import { translator } from "../i18n.ts";
import type { Shared } from "../types.ts";
import { Avatar, AvatarImage } from "./ui/avatar.tsx";
import { Toaster } from "./ui/sonner.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card.tsx";

/** The site's mark and name, as a link home. */
export function Brand() {
  const t = translator(useShared<Shared>().locale);
  return (
    <a href="/" class="flex items-center gap-2 font-medium">
      <Avatar class="size-6 rounded-md">
        <AvatarImage src="/avatar.png" alt="" />
      </Avatar>
      {t("brand")}
    </a>
  );
}

/** A single centred card, for signing in and answering consent requests. */
export default function Page(props: {
  title: string;
  lede?: JSX.Element;
  children: JSX.Element;
  footer?: JSX.Element;
}) {
  const footer = children(() => props.footer);
  return (
    <main class="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div class="flex w-full max-w-sm flex-col items-center gap-6">
        <Brand />
        <Card class="w-full">
          <CardHeader class="text-center">
            <CardTitle class="text-xl">
              <h1 class="text-balance">{props.title}</h1>
            </CardTitle>
            <Show when={props.lede}>
              <CardDescription class="break-words text-pretty">{props.lede}</CardDescription>
            </Show>
          </CardHeader>
          <CardContent class="grid gap-6">{props.children}</CardContent>
          <Show when={footer()}>
            <CardFooter class="grid grid-cols-2 gap-3">{footer()}</CardFooter>
          </Show>
        </Card>
      </div>
      <Toaster position="bottom-right" />
    </main>
  );
}
