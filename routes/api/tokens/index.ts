import { defineHandler } from "void";
import { getAuth } from "void/auth";
import { z } from "zod";
import { VESPER, VESPER_SCOPES } from "#src/server/resources.ts";

const tokenSchema = z.object({
  name: z.string().trim().min(1).max(60),
  scopes: z.array(z.enum(VESPER_SCOPES)).min(1),
});

export const POST = defineHandler.withValidator({ body: tokenSchema })(async (c, { body }) => {
  const { user } = c.get("shared");
  if (!user) return c.json({ message: "Sign in first." }, 401);
  const created = await getAuth(c).api.createApiKey({
    body: {
      name: body.name,
      userId: user.id,
      permissions: { [VESPER]: [...new Set(body.scopes)] },
    },
  });
  return c.json({ key: created.key });
});
