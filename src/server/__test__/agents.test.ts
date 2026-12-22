import { oauthProvider } from "@better-auth/oauth-provider";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { jwt } from "better-auth/plugins";
import { decodeJwt } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { z } from "zod";
import { agentRegistration } from "../agents.ts";
import { VESPER, VESPER_SCOPES } from "../resources.ts";

const ORIGIN = "https://auth.example.test";
const EMAIL = "person@example.test";
const CLAIM = "urn:workos:agent-auth:grant-type:claim";
const ASSERTION = "urn:ietf:params:oauth:grant-type:jwt-bearer";

const text = z.string().default("");
const code = z
  .object({ user_code: z.string(), verification_uri: z.url() })
  .default({ user_code: "", verification_uri: ORIGIN });
const replySchema = z.looseObject({
  error: text,
  registration_id: text,
  claim_token: text,
  claim: code,
  claim_attempt: code,
  access_token: text,
  identity_assertion: text,
});

const agentRegistrations: { id: string }[] = [];

const database = () => ({
  user: [],
  session: [],
  account: [],
  verification: [],
  jwks: [],
  oauthClient: [],
  oauthResource: [],
  oauthClientResource: [],
  oauthAccessToken: [],
  oauthRefreshToken: [],
  oauthConsent: [],
  oauthClientAssertion: [],
  agentRegistration: [...agentRegistrations],
});

function server() {
  const tables = database();
  const auth = betterAuth({
    baseURL: ORIGIN,
    secret: "a-secret-only-for-this-test-0123456789",
    database: memoryAdapter(tables),
    emailAndPassword: { enabled: true },
    rateLimit: { enabled: false },
    databaseHooks: {
      user: { create: { before: async (user) => ({ data: { ...user, emailVerified: true } }) } },
    },
    plugins: [
      jwt({ disableSettingJwtHeader: true }),
      oauthProvider({
        loginPage: "/",
        consentPage: "/consent",
        scopes: [...VESPER_SCOPES],
        resources: [VESPER],
        enforcePerClientResources: false,
      }),
      agentRegistration(),
    ],
  });
  const call = async (path: string, init: RequestInit) => {
    const response = await auth.handler(new Request(`${ORIGIN}/api/auth${path}`, init));
    const body = replySchema.parse(await response.json());
    return { status: response.status, headers: response.headers, body };
  };
  const post = (path: string, body: object, cookie = "") =>
    call(path, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN, cookie },
      body: JSON.stringify(body),
    });
  return {
    tables,
    call,
    post,
    token: (fields: Record<string, string>) =>
      call("/oauth2/token", { method: "POST", body: new URLSearchParams(fields) }),
    signIn: async (email: string) => {
      const { headers } = await post("/sign-up/email", { email, name: "P", password: "password1" });
      return headers
        .getSetCookie()
        .map((cookie) => cookie.split(";")[0])
        .join("; ");
    },
  };
}

const attemptOf = (claim: { verification_uri: string }) =>
  new URL(claim.verification_uri).searchParams.get("claim_attempt_token");

async function register(app: ReturnType<typeof server>) {
  const { body } = await app.post("/agent/identity", { type: "service_auth", login_hint: EMAIL });
  return {
    token: body.claim_token,
    id: body.registration_id,
    answer: { attempt: attemptOf(body.claim), code: body.claim.user_code },
  };
}

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => vi.useRealTimers());

describe("agentRegistration", () => {
  it("advertises service_auth", async () => {
    const { body } = await server().call("/.well-known/oauth-authorization-server", {});
    expect(body.grant_types_supported).toEqual(expect.arrayContaining([CLAIM, ASSERTION]));
    expect(body.agent_auth).toEqual({
      skill: "https://noted-this.date/auth.md",
      identity_endpoint: `${ORIGIN}/api/auth/agent/identity`,
      claim_endpoint: `${ORIGIN}/api/auth/agent/identity/claim`,
      identity_types_supported: ["service_auth"],
    });
  });

  it("issues Vesper tokens after the user enters the code", async () => {
    const app = server();
    const { token, id, answer } = await register(app);
    const cookie = await app.signIn(EMAIL);
    expect((await app.post("/agent/identity/confirm", answer, cookie)).status).toBe(200);

    const { body } = await app.token({ grant_type: CLAIM, claim_token: token });
    expect(body).toMatchObject({ token_type: "Bearer", scope: VESPER_SCOPES.join(" ") });
    expect(decodeJwt(body.access_token)).toMatchObject({ aud: VESPER, azp: id });
    const again = await app.token({ grant_type: CLAIM, claim_token: token });
    expect(again.body.error).toBe("invalid_grant");

    const exchange = { grant_type: ASSERTION, assertion: body.identity_assertion };
    const renewed = await app.token({ ...exchange, resource: VESPER });
    expect(decodeJwt(renewed.body.access_token).aud).toBe(VESPER);
    const other = await app.token({ ...exchange, resource: "https://blog.kawa.ee" });
    expect(other.body.error).toBe("invalid_target");

    await app.post("/agent/identity/revoke", { id }, await app.signIn("other@example.test"));
    expect((await app.token(exchange)).status).toBe(200);
    await app.post("/agent/identity/revoke", { id }, cookie);
    expect((await app.token(exchange)).body.error).toBe("invalid_grant");
  });

  it("stores no usable secret", async () => {
    const app = server();
    const { token, answer } = await register(app);
    const stored = JSON.stringify(app.tables.agentRegistration);
    for (const secret of [token, answer.code, answer.attempt])
      expect(stored).not.toContain(`"${secret}"`);
  });

  it("refuses another account and wrong codes", async () => {
    const app = server();
    const { token, answer } = await register(app);
    const confirm = (code: string, cookie: string) =>
      app.post("/agent/identity/confirm", { ...answer, code }, cookie);
    expect((await confirm(answer.code, "")).status).toBe(401);
    const other = await confirm(answer.code, await app.signIn("other@example.test"));
    expect(other.body.error).toBe("wrong_account");
    const cookie = await app.signIn(EMAIL);
    for (let tries = 0; tries < 5; tries++)
      expect((await confirm("nope", cookie)).body.error).toBe("wrong_code");
    expect((await confirm(answer.code, cookie)).body.error).toBe("claim_expired");
    const poll = await app.token({ grant_type: CLAIM, claim_token: token });
    expect(poll.body.error).toBe("expired_token");
  });

  it("paces polling and renews an expired code", async () => {
    const app = server();
    const { token, answer } = await register(app);
    const poll = async () =>
      (await app.token({ grant_type: CLAIM, claim_token: token })).body.error;
    expect(await poll()).toBe("authorization_pending");
    expect(await poll()).toBe("slow_down");
    vi.advanceTimersByTime(11 * 60 * 1000);
    expect(await poll()).toBe("expired_token");

    const renew = () => app.post("/agent/identity/claim", { claim_token: token, email: EMAIL });
    const { body } = await renew();
    const fresh = { attempt: attemptOf(body.claim_attempt), code: body.claim_attempt.user_code };
    const cookie = await app.signIn(EMAIL);
    expect((await app.post("/agent/identity/confirm", answer, cookie)).status).toBe(410);
    expect((await app.post("/agent/identity/confirm", fresh, cookie)).status).toBe(200);
    expect((await renew()).body.error).toBe("claimed_or_in_flight");
  });

  it("drops registrations nobody claimed", async () => {
    const app = server();
    const { token } = await register(app);
    vi.advanceTimersByTime(25 * 60 * 60 * 1000);
    const renew = () => app.post("/agent/identity/claim", { claim_token: token, email: EMAIL });
    expect((await renew()).body.error).toBe("claim_expired");
    await register(app);
    expect(app.tables.agentRegistration).toHaveLength(1);
    expect((await renew()).body.error).toBe("invalid_claim_token");
  });

  it.each([
    { body: { type: "anonymous" }, error: "anonymous_not_enabled" },
    { body: { type: "identity_assertion" }, error: "issuer_not_enabled" },
    { body: { type: "service_auth" }, error: "invalid_request" },
    { body: { type: "service_auth", login_hint: "someone" }, error: "invalid_request" },
  ])("answers $error to $body", async ({ body, error }) => {
    expect(await server().post("/agent/identity", body)).toMatchObject({
      status: 400,
      body: { error },
    });
  });

  it.each<{ fields: Record<string, string>; error: string }>([
    { fields: { grant_type: CLAIM }, error: "invalid_request" },
    { fields: { grant_type: CLAIM, claim_token: "clm_no" }, error: "invalid_grant" },
    { fields: { grant_type: ASSERTION, assertion: "a.b.c" }, error: "invalid_grant" },
  ])("answers $error to $fields", async ({ fields, error }) => {
    expect((await server().token(fields)).body.error).toBe(error);
  });
});
