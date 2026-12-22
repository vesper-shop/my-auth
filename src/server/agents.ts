import {
  extendOAuthProvider,
  getIssuer,
  type OAuthExtensionGrantHandlerInput,
} from "@better-auth/oauth-provider";
import { APIError, createAuthEndpoint, sessionMiddleware } from "better-auth/api";
import { generateRandomString } from "better-auth/crypto";
import { signJWT, verifyJWT } from "better-auth/plugins";
import type { BetterAuthPlugin, GenericEndpointContext } from "better-auth";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import type { AgentRegistration } from "#src/types.ts";
import { VESPER, VESPER_SCOPES } from "./resources.ts";

// Auth.md (https://workos.com/auth-md) agent registration, `service_auth` only: the agent names the
// user's email, and that user signs in and types the code the agent shows them.
const CLAIM_GRANT = "urn:workos:agent-auth:grant-type:claim";
const ASSERTION_GRANT = "urn:ietf:params:oauth:grant-type:jwt-bearer";

const MODEL = "agentRegistration";
const CODE_SECONDS = 10 * 60;
const CODE_TRIES = 5;
const POLL_SECONDS = 5;
const CLAIM_SECONDS = 24 * 60 * 60;
const ASSERTION_SECONDS = 30 * 24 * 60 * 60;

const digest = (value: string) => createHash("sha256").update(value).digest("base64url");
const later = (seconds: number) => new Date(Date.now() + seconds * 1000);
const emailSchema = z.email().toLowerCase();
const claimSchema = z.object({ claim_token: z.string() });
const assertionSchema = z.object({ assertion: z.string() });

function refuse(
  status: "BAD_REQUEST" | "FORBIDDEN" | "CONFLICT" | "GONE",
  error: string,
  description: string,
): never {
  throw new APIError(status, { error, error_description: description, message: description });
}

function newCode(baseURL: string) {
  const attempt = generateRandomString(32, "a-z", "A-Z", "0-9");
  const code = generateRandomString(6, "0-9");
  return {
    stored: {
      attempt: digest(attempt),
      userCode: digest(`${attempt}.${code}`),
      codeExpiresAt: later(CODE_SECONDS),
      triesLeft: CODE_TRIES,
    },
    shown: {
      user_code: code,
      expires_in: CODE_SECONDS,
      verification_uri: new URL(`/claim?claim_attempt_token=${attempt}`, baseURL).href,
      interval: POLL_SECONDS,
    },
  };
}

function findRegistration(
  ctx: GenericEndpointContext,
  field: "id" | "claimToken" | "attempt",
  value: string,
) {
  return ctx.context.adapter.findOne<AgentRegistration>({
    model: MODEL,
    where: [{ field, value }],
  });
}

async function issue(
  { ctx, provider }: OAuthExtensionGrantHandlerInput,
  registration: AgentRegistration,
  userId: string,
  tokenResponse: Record<string, string>,
) {
  if ("resource" in ctx.body && ctx.body.resource !== VESPER)
    refuse("BAD_REQUEST", "invalid_target", `Agents get tokens for ${VESPER} only.`);
  const user = await ctx.context.internalAdapter.findUserById(userId);
  if (!user) refuse("BAD_REQUEST", "invalid_grant", "The user no longer exists.");
  return provider.issueTokens({
    client: { clientId: registration.id, redirectUris: [] },
    scopes: [...VESPER_SCOPES],
    user,
    resources: [VESPER],
    tokenResponse,
  });
}

async function claimGrant(grant: OAuthExtensionGrantHandlerInput) {
  const { ctx, opts } = grant;
  const { data: body } = claimSchema.safeParse(ctx.body);
  if (!body) refuse("BAD_REQUEST", "invalid_request", "Send claim_token.");
  const claimToken = digest(body.claim_token);
  const registration = await findRegistration(ctx, "claimToken", claimToken);
  if (!registration) refuse("BAD_REQUEST", "invalid_grant", "Unknown claim_token; register again.");
  const { id, userId } = registration;
  if (!userId) {
    const now = new Date();
    if (registration.codeExpiresAt < now || registration.triesLeft === 0)
      refuse("BAD_REQUEST", "expired_token", "Ask the claim endpoint for a new user_code.");
    const tooSoon = registration.polledAt && registration.polledAt > later(-POLL_SECONDS);
    await ctx.context.adapter.updateMany({
      model: MODEL,
      where: [{ field: "id", value: id }],
      update: { polledAt: now },
    });
    if (tooSoon) refuse("BAD_REQUEST", "slow_down", `Poll every ${POLL_SECONDS} seconds.`);
    refuse("BAD_REQUEST", "authorization_pending", "The user has not entered the code yet.");
  }
  const expiresAt = later(ASSERTION_SECONDS);
  const redeemed = await ctx.context.adapter.updateMany({
    model: MODEL,
    where: [
      { field: "id", value: id },
      { field: "claimToken", value: claimToken },
    ],
    update: { claimToken: null, expiresAt },
  });
  if (redeemed === 0) refuse("BAD_REQUEST", "invalid_grant", "The claim_token was already used.");
  const issuer = getIssuer(ctx, opts);
  const assertion = await signJWT(ctx, {
    header: { typ: "oauth-id-jag+jwt" },
    payload: {
      iss: issuer,
      aud: issuer,
      sub: id,
      jti: randomUUID(),
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(expiresAt.getTime() / 1000),
    },
  });
  return issue(grant, registration, userId, {
    identity_assertion: assertion,
    assertion_expires: expiresAt.toISOString(),
  });
}

async function assertionGrant(grant: OAuthExtensionGrantHandlerInput) {
  const { ctx, opts } = grant;
  const { data: body } = assertionSchema.safeParse(ctx.body);
  if (!body) refuse("BAD_REQUEST", "invalid_request", "Send assertion.");
  const issuer = getIssuer(ctx, opts);
  const claims = await verifyJWT(body.assertion, { jwt: { issuer, audience: issuer } });
  const registration = claims && claims.sub ? await findRegistration(ctx, "id", claims.sub) : null;
  if (!registration || !registration.userId)
    refuse("BAD_REQUEST", "invalid_grant", "The assertion expired or was revoked; register again.");
  return issue(grant, registration, registration.userId, {});
}

export function agentRegistration() {
  return {
    id: "agent-registration",
    schema: {
      [MODEL]: {
        fields: {
          email: { type: "string", required: true },
          claimToken: { type: "string", required: false, unique: true },
          attempt: { type: "string", required: false, unique: true },
          userCode: { type: "string", required: true },
          codeExpiresAt: { type: "date", required: true },
          triesLeft: { type: "number", required: true },
          polledAt: { type: "date", required: false },
          userId: {
            type: "string",
            required: false,
            references: { model: "user", field: "id", onDelete: "cascade" },
            index: true,
          },
          createdAt: { type: "date", required: true },
          expiresAt: { type: "date", required: true },
        },
      },
    },
    rateLimit: [{ pathMatcher: (path) => path.startsWith("/agent/identity"), window: 60, max: 10 }],
    init(ctx) {
      extendOAuthProvider(ctx, {
        grants: { [CLAIM_GRANT]: claimGrant, [ASSERTION_GRANT]: assertionGrant },
        metadata: ({ ctx: request }) => ({
          agent_auth: {
            skill: new URL("/auth.md", VESPER).href,
            identity_endpoint: `${request.context.baseURL}/agent/identity`,
            claim_endpoint: `${request.context.baseURL}/agent/identity/claim`,
            identity_types_supported: ["service_auth"],
          },
        }),
      });
    },
    endpoints: {
      registerAgent: createAuthEndpoint(
        "/agent/identity",
        {
          method: "POST",
          body: z.object({ type: z.string(), login_hint: z.string().optional() }),
          metadata: { noStore: true },
        },
        async (ctx) => {
          const { type, login_hint: hint } = ctx.body;
          if (type === "anonymous")
            refuse("BAD_REQUEST", "anonymous_not_enabled", "Register with service_auth.");
          if (type === "identity_assertion")
            refuse("BAD_REQUEST", "issuer_not_enabled", "Register with service_auth.");
          const email = emailSchema.safeParse(hint);
          if (type !== "service_auth" || !email.success)
            refuse("BAD_REQUEST", "invalid_request", "Send service_auth and the user's email.");
          await ctx.context.adapter.deleteMany({
            model: MODEL,
            where: [{ field: "expiresAt", operator: "lt", value: new Date() }],
          });
          const claimToken = `clm_${generateRandomString(32, "a-z", "A-Z", "0-9")}`;
          const code = newCode(ctx.context.baseURL);
          const expiresAt = later(CLAIM_SECONDS);
          const { id } = await ctx.context.adapter.create<
            Omit<AgentRegistration, "id">,
            AgentRegistration
          >({
            model: MODEL,
            data: {
              ...code.stored,
              email: email.data,
              claimToken: digest(claimToken),
              polledAt: null,
              userId: null,
              createdAt: new Date(),
              expiresAt,
            },
          });
          return ctx.json({
            registration_id: id,
            registration_type: "service_auth",
            claim_url: `${ctx.context.baseURL}/agent/identity/claim`,
            claim_token: claimToken,
            claim_token_expires: expiresAt.toISOString(),
            post_claim_scopes: VESPER_SCOPES,
            claim: code.shown,
          });
        },
      ),
      renewAgentCode: createAuthEndpoint(
        "/agent/identity/claim",
        {
          method: "POST",
          body: z.object({ claim_token: z.string(), email: emailSchema }),
          metadata: { noStore: true },
        },
        async (ctx) => {
          const { claim_token: claimToken, email } = ctx.body;
          const registration = await findRegistration(ctx, "claimToken", digest(claimToken));
          if (!registration || registration.email !== email)
            refuse("BAD_REQUEST", "invalid_claim_token", "Unknown claim_token; register again.");
          if (registration.expiresAt < new Date())
            refuse("GONE", "claim_expired", "The registration expired; register again.");
          const code = newCode(ctx.context.baseURL);
          const renewed = await ctx.context.adapter.updateMany({
            model: MODEL,
            where: [
              { field: "id", value: registration.id },
              { field: "userId", value: null },
            ],
            update: code.stored,
          });
          if (renewed === 0)
            refuse("CONFLICT", "claimed_or_in_flight", "The user already entered the code.");
          return ctx.json({
            registration_id: registration.id,
            claim_attempt_id: code.stored.attempt,
            status: "initiated",
            expires_at: registration.expiresAt.toISOString(),
            claim_attempt: code.shown,
          });
        },
      ),
      confirmAgent: createAuthEndpoint(
        "/agent/identity/confirm",
        {
          method: "POST",
          body: z.object({ attempt: z.string(), code: z.string() }),
          use: [sessionMiddleware],
        },
        async (ctx) => {
          const { attempt, code } = ctx.body;
          const { user } = ctx.context.session;
          const registration = await findRegistration(ctx, "attempt", digest(attempt));
          if (!registration || registration.codeExpiresAt < new Date())
            refuse("GONE", "claim_expired", "The code expired.");
          if (!user.emailVerified || user.email.toLowerCase() !== registration.email)
            refuse("FORBIDDEN", "wrong_account", "The request names another email.");
          const tried = await ctx.context.adapter.incrementOne<AgentRegistration>({
            model: MODEL,
            where: [
              { field: "attempt", value: digest(attempt) },
              { field: "triesLeft", operator: "gt", value: 0 },
            ],
            increment: { triesLeft: -1 },
          });
          if (!tried) refuse("GONE", "claim_expired", "The code expired.");
          if (tried.userCode !== digest(`${attempt}.${code}`))
            refuse("BAD_REQUEST", "wrong_code", "The code is wrong.");
          await ctx.context.adapter.updateMany({
            model: MODEL,
            where: [{ field: "attempt", value: digest(attempt) }],
            update: { userId: user.id, attempt: null },
          });
          return ctx.json({ success: true });
        },
      ),
      revokeAgent: createAuthEndpoint(
        "/agent/identity/revoke",
        { method: "POST", body: z.object({ id: z.string() }), use: [sessionMiddleware] },
        async (ctx) => {
          await ctx.context.adapter.deleteMany({
            model: MODEL,
            where: [
              { field: "id", value: ctx.body.id },
              { field: "userId", value: ctx.context.session.user.id },
            ],
          });
          return ctx.json({ success: true });
        },
      ),
    },
  } satisfies BetterAuthPlugin;
}
