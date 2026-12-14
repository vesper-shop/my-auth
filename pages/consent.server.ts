import { defineHandler, type InferProps } from "void";
import { db, sql } from "void/db";
import { isScope } from "#src/i18n.ts";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const url = new URL(c.req.url);
  if (!c.get("shared").user) return c.redirect(`/?${url.searchParams}`);
  const clientId = url.searchParams.get("client_id");
  const scope = url.searchParams.get("scope");
  if (!clientId || !scope) return c.redirect("/");
  const client = await db.get<{ name: string | null }>(
    sql`SELECT name FROM oauthClient WHERE clientId = ${clientId}`,
  );
  if (!client) return c.redirect("/");
  return { client: client.name || clientId, scopes: scope.split(" ").filter(isScope) };
});
