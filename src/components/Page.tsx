import { useShared } from "@void/solid";
import { Show, type JSX } from "solid-js";
import { translator } from "../i18n.ts";
import type { Shared } from "../types.ts";
import { Avatar } from "./ui/avatar.tsx";
import { Toaster } from "./ui/toaster.tsx";

export default function Page(props: {
  title: string;
  lede: JSX.Element | null;
  children: JSX.Element | null;
}) {
  const shared = useShared<Shared>();
  const t = translator(shared.locale);
  return (
    <main class="flex min-h-svh items-center justify-center p-5">
      <div class="bg-muted shadow-card w-full max-w-100 rounded-xl border">
        <div class="bg-surface shadow-panel -m-px grid gap-8 rounded-xl border px-6 py-8 sm:px-10">
          <header class="grid justify-items-center gap-1 text-center">
            <Show
              when={shared.user}
              fallback={<Avatar src="/avatar.png" name={t("brand")} class="mb-4 size-12" />}
            >
              {(user) => <Avatar src={user().image} name={user().name} class="mb-4 size-12" />}
            </Show>
            <h1 class="text-lg font-bold text-balance">{props.title}</h1>
            <Show when={props.lede}>
              <p class="text-muted-foreground break-words text-pretty">{props.lede}</p>
            </Show>
          </header>
          {props.children}
        </div>
        <footer class="text-muted-foreground truncate px-6 py-4 text-center font-medium">
          <a href="/" class="hover:text-foreground rounded-sm transition-colors">
            {shared.user ? shared.user.email : t("brand")}
          </a>
        </footer>
      </div>
      <Toaster />
    </main>
  );
}
