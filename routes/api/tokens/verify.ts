import { defineHandler } from "void";
import { getAuth } from "void/auth";
import { z } from "zod";
import { VESPER } from "#src/server/resources.ts";

const verifySchema = z.object({ token: z.string(), resource: z.string() });

export const POST = defineHandler.withValidator({ body: verifySchema })(async (c, { body }) => {
  const { key } = await getAuth(c).api.verifyApiKey({ body: { key: body.token } });
  const scopes = key && body.resource === VESPER && key.permissions && key.permissions[VESPER];
  if (!key || !scopes) return c.json({ message: "Invalid token." }, 401);
  return c.json({ sub: key.referenceId, scope: scopes.join(" "), name: key.name || "" });
});
