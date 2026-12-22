import type { Locale } from "./i18n.ts";

export interface Shared {
  locale: Locale;
  user: { id: string; name: string; email: string; image: string | null } | null;
}

export interface AgentRegistration {
  id: string;
  email: string;
  claimToken: string | null;
  attempt: string | null;
  userCode: string;
  codeExpiresAt: Date;
  triesLeft: number;
  polledAt: Date | null;
  userId: string | null;
  createdAt: Date;
  expiresAt: Date;
}

declare module "void" {
  interface CloudContextVariables {
    shared: Shared;
  }
}
