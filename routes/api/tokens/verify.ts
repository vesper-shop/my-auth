import { defineHandler } from "void";
import { getAuth } from "void/auth";
import { z } from "zod";

const verifySchema = z.object({ token: z.string(), resource: z.string() });

export const POST = defineHandler.withValidator({ body: verifySchema })(async (c, { body }) => {
  const { key } = await getAuth(c).api.verifyApiKey({ body: { key: body.token } });
  const scopes = key && key.permissions && key.permissions[body.resource];
  if (!key || !scopes) return c.json({ message: "Invalid token." }, 401);
  return c.json({ sub: key.referenceId, scope: scopes.join(" "), name: key.name || "" });
});
