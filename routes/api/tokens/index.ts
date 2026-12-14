import { defineHandler } from "void";
import { getAuth } from "void/auth";
import { z } from "zod";
import { RESOURCES } from "../../../auth.ts";

const tokenSchema = z.object({
  name: z.string().trim().min(1).max(60),
  resource: z.string().refine((resource) => resource in RESOURCES, "No such resource."),
});

export const POST = defineHandler.withValidator({ body: tokenSchema })(async (c, { body }) => {
  const { user } = c.get("shared");
  if (!user) return c.json({ message: "Sign in first." }, 401);
  const created = await getAuth(c).api.createApiKey({
    body: {
      name: body.name,
      userId: user.id,
      permissions: { [body.resource]: RESOURCES[body.resource]!.scopes },
    },
  });
  return c.json({ key: created.key });
});
