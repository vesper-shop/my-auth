import { expect, request as api, test, type Page } from "@playwright/test";
import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, decodeJwt, jwtVerify } from "jose";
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
  const answer: { url: string } = await (await returning.get(authorize.href)).json();
  const location = new URL(answer.url);
  expect(location.origin + location.pathname).toBe(REDIRECT);
  expect(location.searchParams.get("code")).toBeTruthy();
  deleteUser(account.userId);
});

test("an AI client registers itself and gets a token bound to one resource", async ({
  browser,
  baseURL,
}) => {
  const account = signIn("MCP Person");
  const page = await browser.newPage({ storageState: account.state });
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
  let code = "";
  await page.route(`${REDIRECT}**`, (route) => {
    code = new URL(route.request().url()).searchParams.get("code")!;
    return route.fulfill({ body: "done" });
  });
  const resource = "https://blog.kawa.ee";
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
  const tokens = await (
    await anonymous.post(discovery.token_endpoint, {
      form: {
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT,
        client_id: clientId,
        code_verifier: verifier,
        resource,
      },
    })
  ).json();
  const { payload } = await jwtVerify(
    tokens.access_token,
    createRemoteJWKSet(new URL(discovery.jwks_uri)),
    {
      issuer: discovery.issuer,
      audience: resource,
    },
  );
  expect(payload.sub).toBe(account.userId);
  deleteUser(account.userId);
});

test("a personal token works for its one resource until it is revoked", async ({ browser }) => {
  const account = signIn("Token Person");
  const page = await browser.newPage({ storageState: account.state });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "New token" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("journal");
  await dialog.getByLabel("Service").selectOption("https://noted-this.date/mcp");
  await dialog.getByRole("button", { name: "Create token" }).click();
  const token = await dialog.locator("[data-secret]").innerText();
  expect(token).toMatch(/^mat_/);
  await dialog.getByRole("button", { name: "Done" }).click();

  const verify = (resource: string) =>
    page.request.post("/api/tokens/verify", { data: { token, resource } });
  const granted = await verify("https://noted-this.date/mcp");
  expect(await granted.json()).toEqual({
    sub: account.userId,
    scope: expect.stringContaining("entries:read"),
    name: "journal",
  });
  expect((await verify("https://blog.kawa.ee")).status()).toBe(401);

  await page.getByRole("listitem").filter({ hasText: "journal" }).getByRole("button").click();
  await page.getByRole("dialog").getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText("No tokens yet.")).toBeVisible();
  expect((await verify("https://noted-this.date/mcp")).status()).toBe(401);
  deleteUser(account.userId);
});
