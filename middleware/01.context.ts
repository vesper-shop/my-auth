import { defineMiddleware } from "void";
import { getSession } from "void/auth";
import { negotiate } from "#src/i18n.ts";
import type { Shared } from "#src/types.ts";

export default defineMiddleware(async (c, next) => {
  const session = getSession();
  const shared: Shared = {
    locale: negotiate(c.req.header("accept-language") || null),
    user: session
      ? {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          image: session.user.image ?? null,
        }
      : null,
  };
  c.set("shared", shared);
  c.set("headDefaults", { htmlAttrs: { lang: shared.locale } });
  await next();
});
