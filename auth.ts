import { apiKey } from "@better-auth/api-key";
import { oauthProvider } from "@better-auth/oauth-provider";
import { APIError } from "better-auth/api";
import { passkey } from "@better-auth/passkey";
import { jwt } from "better-auth/plugins";
import { defineAuth } from "void/auth";
import { z } from "zod";
import { agentRegistration } from "#src/server/agents.ts";
import { socialProviders } from "#src/server/providers.ts";
import { mayUse, RESOURCES } from "#src/server/resources.ts";

const secret = z.string().catch("");
const envSchema = z.object({
  AUTH_GITHUB_CLIENT_ID: secret,
  AUTH_GITHUB_CLIENT_SECRET: secret,
  AUTH_GOOGLE_CLIENT_ID: secret,
  AUTH_GOOGLE_CLIENT_SECRET: secret,
});

export const SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  ...Object.values(RESOURCES).flatMap((resource) => resource.scopes),
];

const LOOPBACK = ["localhost", "127.0.0.1", "[::1]"];

export default defineAuth(({ defaults, env, request }) => {
  const origin = new URL(request.url).origin;
  return {
    ...defaults,
    trustedOrigins: [origin],
    disabledPaths: [...(defaults.disabledPaths || []), "/token"],
    emailAndPassword: { enabled: false },
    logger: { level: "error" },
    socialProviders: socialProviders(envSchema.parse(env)),
    account: {
      ...defaults.account,
      accountLinking: { enabled: true, disableImplicitLinking: true, allowDifferentEmails: true },
    },
    session: {
      ...defaults.session,
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 60 * 5 },
    },
    advanced: { ...defaults.advanced, cookiePrefix: "auth" },
    plugins: [
      passkey({ rpID: new URL(origin).hostname, rpName: "Personal sign-in", origin }),
      jwt({ disableSettingJwtHeader: true }),
      oauthProvider({
        loginPage: "/",
        consentPage: "/consent",
        scopes: SCOPES,
        resources: Object.keys(RESOURCES),
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        enforcePerClientResources: false,
        allowInsecureRedirectUri: (url) => LOOPBACK.includes(url.hostname),
        customAccessTokenClaims: ({ user, resources }) => {
          const refused = (resources || []).filter(
            (resource) => !user || !mayUse(resource, user.id),
          );
          if (refused.length)
            throw new APIError("BAD_REQUEST", {
              error: "invalid_target",
              error_description: `${refused.join(", ")} is personal to its owner.`,
            });
          return {};
        },
      }),
      agentRegistration(),
      apiKey({ defaultPrefix: "mat_", rateLimit: { enabled: false } }),
    ],
  };
});
