import type { Locale } from "./i18n.ts";

export interface Shared {
  locale: Locale;
  user: { id: string; name: string; email: string; image: string | null } | null;
}

declare module "void" {
  interface CloudContextVariables {
    shared: Shared;
  }
}
