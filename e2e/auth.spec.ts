import { expect, request as api, test, type Page } from "@playwright/test";
import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, decodeJwt, jwtVerify } from "jose";
import { OWNER_ID } from "../src/server/resources.ts";
import { addClient, deleteUser, signIn } from "./local.ts";

const REDIRECT = "http://127.0.0.1:43124/callback";

async function addAuthenticator(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
    },
  });
}

test("a signed-in user adds a passkey, signs out and signs back in with it", async ({
  browser,
}) => {
  const account = signIn("Passkey Person");
  const page = await browser.newPage({ storageState: account.state });
  await addAuthenticator(page);
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Passkey Person" })).toBeVisible();
  await expect(page.getByText("No passkeys yet.")).toBeVisible();
  await page.getByRole("button", { name: "Add passkey" }).click();
  await page.getByRole("dialog").getByLabel("Name, e.g. MacBook").fill("Laptop");
  await page.getByRole("button", { name: "Create passkey" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Laptop" })).toBeVisible();
  await expect(page.getByText("No passkeys yet.")).toBeHidden();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Sign in with passkey" }).click();
  await expect(page.getByRole("heading", { name: "Passkey Person" })).toBeVisible();
  deleteUser(account.userId);
});

test("an app signs in over OpenID Connect, asking once for consent", async ({
  browser,
  baseURL,
}) => {
  const account = signIn("OIDC Person");
  const page = await browser.newPage({ storageState: account.state });
  const anonymous = await api.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const discovery = await (await anonymous.get("/.well-known/openid-configuration")).json();
  expect(discovery.issuer).toBe(`${baseURL}/api/auth`);
  const clientId = addClient("Notebook", REDIRECT, false);
  let code = "";
  await page.route(`${REDIRECT}**`, (route) => {
    code = new URL(route.request().url()).searchParams.get("code")!;
    return route.fulfill({ body: "done" });
  });
  const verifier = randomBytes(32).toString("base64url");
  const authorize = new URL(discovery.authorization_endpoint);
  authorize.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: REDIRECT,
    scope: "openid profile email",
    state: "e2e",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  await page.goto(authorize.href, { waitUntil: "networkidle" });
  await expect(page.getByText("Notebook asks for:")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveText([
    "Confirm who you are",
    "Your name and avatar",
    "Your email address",
  ]);
  await page.getByRole("button", { name: "Allow" }).click();
  await expect.poll(() => code).not.toBe("");
  const tokens = await (
    await anonymous.post(discovery.token_endpoint, {
      form: {
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT,
        client_id: clientId,
        code_verifier: verifier,
      },
    })
  ).json();
  expect(decodeJwt(tokens.id_token).sub).toBe(account.userId);
  const profile = await (
    await anonymous.get(discovery.userinfo_endpoint, {
      headers: { authorization: `Bearer ${tokens.access_token}` },
    })
  ).json();
  expect(profile).toMatchObject({ sub: account.userId, name: "OIDC Person" });
  deleteUser(account.userId);
});

test("a first-party app skips consent and an unknown visitor lands on sign-in", async ({
  browser,
  baseURL,
}) => {
  const clientId = addClient("Vesper", REDIRECT, true);
  const page = await browser.newPage({ storageState: { cookies: [], origins: [] } });
  const authorize = new URL("/api/auth/oauth2/authorize", baseURL);
  authorize.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: REDIRECT,
    scope: "openid profile email",
    state: "e2e",
    code_challenge: createHash("sha256").update("x".repeat(43)).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  await page.goto(authorize.href, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Continue to Vesper" })).toBeVisible();
  const account = signIn("Returning Person");
  const returning = await api.newContext({ baseURL, storageState: account.state });
  const answer = await returning.get(authorize.href, { maxRedirects: 0 });
  const location = new URL(String(answer.headers().location));
  expect(location.origin + location.pathname).toBe(REDIRECT);
  expect(location.searchParams.get("code")).toBeTruthy();
  deleteUser(account.userId);
});

test("an AI client gets a token bound to one resource, and personal resources only for the owner", async ({
  browser,
  baseURL,
}) => {
  const anonymous = await api.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const discovery = await (await anonymous.get("/.well-known/openid-configuration")).json();
  const registered = await anonymous.post(discovery.registration_endpoint, {
    data: {
      client_name: "Some AI",
      redirect_uris: [REDIRECT],
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
    },
  });
  expect(registered.status()).toBe(201);
  const { client_id: clientId } = await registered.json();
  const resource = "https://blog.kawa.ee";

  async function exchange(account: ReturnType<typeof signIn>) {
    const page = await browser.newPage({ storageState: account.state });
    let code = "";
    await page.route(`${REDIRECT}**`, (route) => {
      code = new URL(route.request().url()).searchParams.get("code")!;
      return route.fulfill({ body: "done" });
    });
    const verifier = randomBytes(32).toString("base64url");
    const authorize = new URL(discovery.authorization_endpoint);
    authorize.search = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: REDIRECT,
      scope: "openid profile",
      state: "e2e",
      resource,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
    }).toString();
    await page.goto(authorize.href, { waitUntil: "networkidle" });
    await expect(page.getByText("Some AI asks for:")).toBeVisible();
    await page.getByRole("button", { name: "Allow" }).click();
    await expect.poll(() => code).not.toBe("");
    await page.close();
    return anonymous.post(discovery.token_endpoint, {
      form: {
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT,
        client_id: clientId,
        code_verifier: verifier,
        resource,
      },
    });
  }

  const owner = signIn("Owner", OWNER_ID);
  const granted = await exchange(owner);
  const { payload } = await jwtVerify(
    (await granted.json()).access_token,
    createRemoteJWKSet(new URL(discovery.jwks_uri)),
    { issuer: discovery.issuer, audience: resource },
  );
  expect(payload.sub).toBe(OWNER_ID);
  deleteUser(OWNER_ID);

  const stranger = signIn("Stranger");
  const refused = await exchange(stranger);
  expect(refused.status()).toBe(400);
  expect(await refused.json()).toMatchObject({ error: "invalid_target" });
  deleteUser(stranger.userId);
});

test("a personal token works for Vesper with the ticked permissions until it is revoked", async ({
  browser,
}) => {
  const account = signIn("Token Person");
  const page = await browser.newPage({ storageState: account.state });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "New token" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("journal");
  const create = dialog.getByRole("button", { name: "Create token" });
  await expect(create).toBeDisabled();
  for (const scope of ["Read your records", "See your photos"]) {
    await dialog.getByText(scope).click();
    await expect(dialog.getByRole("checkbox", { name: scope })).toBeChecked();
  }
  await page.screenshot({ path: test.info().outputPath("token-scopes.png") });
  await create.click();
  const token = await dialog.locator("[data-secret]").innerText();
  expect(token).toMatch(/^mat_/);
  await dialog.getByRole("button", { name: "Done" }).click();

  const verify = (resource: string) =>
    page.request.post("/api/tokens/verify", { data: { token, resource } });
  const granted = await verify("https://noted-this.date/mcp");
  expect(await granted.json()).toEqual({
    sub: account.userId,
    scope: "entries:read photos:read",
    name: "journal",
  });
  expect((await verify("https://blog.kawa.ee")).status()).toBe(401);
  const row = page.getByRole("listitem").filter({ hasText: "journal" });
  for (const scope of ["Read your records", "See your photos"])
    await expect(row.getByText(scope)).toBeVisible();
  for (const scopes of [[], ["entries:read", "admin"]])
    expect(
      (
        await page.request.post("/api/tokens", {
          data: { name: "wide", scopes },
        })
      ).status(),
    ).toBe(400);

  await page.getByRole("listitem").filter({ hasText: "journal" }).getByRole("button").click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText("No tokens yet.")).toBeVisible();
  expect((await verify("https://noted-this.date/mcp")).status()).toBe(401);
  deleteUser(account.userId);
});

test("an agent registers with an email and gets a Vesper token once its user types the code", async ({
  browser,
  baseURL,
}) => {
  const account = signIn("Agent Person");
  const agent = await api.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const discovery = await (
    await agent.get("/api/auth/.well-known/oauth-authorization-server")
  ).json();
  const registration = await (
    await agent.post(discovery.agent_auth.identity_endpoint, {
      data: { type: "service_auth", login_hint: `${account.userId}@example.test` },
    })
  ).json();
  const poll = () =>
    agent.post(discovery.token_endpoint, {
      form: {
        grant_type: "urn:workos:agent-auth:grant-type:claim",
        claim_token: registration.claim_token,
      },
    });
  expect(await (await poll()).json()).toMatchObject({ error: "authorization_pending" });

  const visitor = await browser.newPage({ storageState: { cookies: [], origins: [] } });
  await visitor.goto(registration.claim.verification_uri);
  await expect(visitor.getByRole("heading", { name: "Continue to Vesper" })).toBeVisible();

  const page = await browser.newPage({ storageState: account.state });
  await page.goto(registration.claim.verification_uri, { waitUntil: "networkidle" });
  await page.screenshot({ path: test.info().outputPath("claim.png"), fullPage: true });
  const code = page.getByLabel("The 6-digit code your agent shows");
  await code.fill(registration.claim.user_code === "000000" ? "111111" : "000000");
  await page.getByRole("button", { name: "Connect" }).click();
  await expect(page.getByText("That code is wrong.")).toBeVisible();
  await code.fill(registration.claim.user_code);
  await page.getByRole("button", { name: "Connect" }).click();
  await expect(page.getByText("Connected. Go back to your agent.")).toBeVisible();

  const tokens = await (await poll()).json();
  const { payload } = await jwtVerify(
    tokens.access_token,
    createRemoteJWKSet(new URL(discovery.jwks_uri)),
    { issuer: discovery.issuer, audience: "https://noted-this.date/mcp" },
  );
  expect(payload.sub).toBe(account.userId);

  await page.goto("/", { waitUntil: "networkidle" });
  const row = page.getByRole("listitem").filter({ hasText: "Connected" });
  await expect(row).toContainText(String(new Date().getUTCFullYear()));
  await page.screenshot({ path: test.info().outputPath("agents.png"), fullPage: true });
  await row.getByRole("button", { name: "Revoke" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Revoke" }).click();
  await expect(row).toBeHidden();
  deleteUser(account.userId);
});
