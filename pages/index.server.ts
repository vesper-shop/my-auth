import { defineHandler, defineHead, type InferProps } from "void";
import { db, sql } from "void/db";
import { VESPER, VESPER_SCOPES } from "#src/server/resources.ts";
import { env } from "void/env";
import { isScope, translator } from "#src/i18n.ts";
import { enabledProviders } from "#src/server/providers.ts";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const query = new URL(c.req.url).searchParams;
  const providers = enabledProviders(env);
  const { user } = c.get("shared");
  if (user) {
    const [passkeys, accounts, tokens, agents] = await Promise.all([
      db.all<{ id: string; name: string | null }>(
        sql`SELECT id, name FROM passkey WHERE userId = ${user.id} ORDER BY createdAt`,
      ),
      db.all<{ id: string; providerId: string }>(
        sql`SELECT id, providerId FROM account WHERE userId = ${user.id}`,
      ),
      db.all<{ id: string; name: string | null; start: string | null; permissions: string }>(
        sql`SELECT id, name, start, permissions FROM apikey WHERE referenceId = ${user.id} ORDER BY createdAt`,
      ),
      db.all<{ id: string; createdAt: number }>(
        sql`SELECT id, createdAt FROM agentRegistration
          WHERE userId = ${user.id} AND expiresAt > ${Date.now()} ORDER BY createdAt`,
      ),
    ]);
    return {
      providers,
      account: {
        passkeys,
        accounts,
        tokens: tokens.map((token) => ({
          id: token.id,
          name: token.name || "",
          start: token.start || "",
          scopes: (
            (JSON.parse(token.permissions) as Record<string, string[]>)[VESPER] || []
          ).filter(isScope),
        })),
        scopes: [...VESPER_SCOPES],
        agents,
      },
      client: null,
      linking: null,
    };
  }
  const clientId = query.get("client_id");
  const client = clientId
    ? await db.get<{ name: string | null }>(
        sql`SELECT name FROM oauthClient WHERE clientId = ${clientId}`,
      )
    : null;
  const attempt = query.get("attempt");
  return {
    providers,
    account: null,
    client: client ? client.name : null,
    linking:
      query.get("error") === "account_not_linked"
        ? providers.find((provider) => provider === attempt) || null
        : null,
  };
});

export const head = defineHead((c) => ({
  title: translator(c.get("shared").locale)("signIn.title"),
}));
