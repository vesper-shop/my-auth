import { defineHandler, defineHead, type InferProps } from "void";
import { env } from "void/env";
import { translator } from "#src/i18n.ts";
import { enabledProviders } from "#src/server/providers.ts";
import { VESPER_SCOPES } from "#src/server/resources.ts";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => {
  const attempt = c.req.query("claim_attempt_token");
  if (!attempt) return c.redirect("/");
  return { attempt, providers: enabledProviders(env), scopes: [...VESPER_SCOPES] };
});

export const head = defineHead((c) => ({
  title: translator(c.get("shared").locale)("claim.title"),
}));
