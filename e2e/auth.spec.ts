import { expect, request as api, test, type Page } from "@playwright/test";
import { createHash, randomBytes } from "node:crypto";
import { decodeJwt } from "jose";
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
  await expect(page.getByRole("listitem").filter({ hasText: "Passkey" }).first()).toBeVisible();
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
