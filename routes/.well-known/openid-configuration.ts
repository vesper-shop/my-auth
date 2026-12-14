import { oauthProviderOpenIdConfigMetadata } from "@better-auth/oauth-provider";
import { defineHandler } from "void";
import { getAuth } from "void/auth";

export const GET = defineHandler((c) => oauthProviderOpenIdConfigMetadata(getAuth(c))(c.req.raw));
