import { defineHandler, defineHead, type InferProps } from "void";
import { db, sql } from "void/db";
import { env } from "void/env";
import { translator } from "#src/i18n.ts";
import { enabledProviders } from "#src/server/providers.ts";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const query = new URL(c.req.url).searchParams;
  const providers = enabledProviders(env);
  const { user } = c.get("shared");
  if (user) {
    const [passkeys, accounts] = await Promise.all([
      db.all<{ id: string; name: string | null }>(
        sql`SELECT id, name FROM passkey WHERE userId = ${user.id} ORDER BY createdAt`,
      ),
      db.all<{ id: string; providerId: string }>(
        sql`SELECT id, providerId FROM account WHERE userId = ${user.id}`,
      ),
    ]);
    return { providers, account: { passkeys, accounts }, client: null, linking: null };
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
