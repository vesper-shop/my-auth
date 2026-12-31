# Deployment

The Worker `my-auth` serves `auth.yiming1234.cn` and deploys every push to `main` through Workers Builds. Its build
command is `pnpm check && pnpm exec playwright install chromium && pnpm e2e && pnpm build`, so a failing check or test
stops the deploy; its deploy command is `void deploy`, which applies `db/migrations`. Both live in the Cloudflare build
trigger, not in this repository, and there is no GitHub Actions CI. Passkeys are bound to the host, so the domain must
not change.

## Secrets

`BETTER_AUTH_SECRET`, `AUTH_GITHUB_CLIENT_ID`, `AUTH_GITHUB_CLIENT_SECRET`, `AUTH_GOOGLE_CLIENT_ID` and
`AUTH_GOOGLE_CLIENT_SECRET`. Provider callbacks are `<origin>/api/auth/callback/github` and `/google`. Locally they
go in `.env`; without them only passkeys sign in.

## Clients

Discovery is at `/.well-known/openid-configuration`. Protected resources are `RESOURCES` in `src/server/resources.ts`. Each is `owner` (my-blog, my-memos, my-status: only `OWNER_ID`
gets tokens for it, anyone else is refused with `invalid_target`) or `anyone` (Vesper, where each user reaches only
their own workspace); a token
request with `resource=<one of them>` returns a JWT whose `aud` is that resource, and resources verify it locally
against `/api/auth/jwks`. Other clients, such as MCP hosts, register themselves at the registration endpoint without
credentials and always see the consent page; plain-http redirects are accepted only on loopback hosts.

Agents without a browser register for Vesper with [Auth.md](https://workos.com/auth-md) (`src/server/agents.ts`). They follow
Vesper's `apps/web/public/auth.md`; change both together.

Personal tokens are better-auth API keys with the prefix `mat_`, for services that call Vesper with no one present
(my-memos, my-moment, my-agent). They are made on the account page with at least one Vesper scope ticked (`permissions` maps
Vesper's resource to them). Vesper checks one with `POST /api/tokens/verify` (`{ token, resource }`), which answers
`{ sub, scope, name }`, or 401 for any other resource. People and their apps use OAuth instead.

A first-party app is a row in `oauthClient` (its list columns hold a JSON array encoded once more as a string): a
public PKCE client that skips consent:

```sql
INSERT INTO oauthClient (id, clientId, name, redirectUris, scopes, grantTypes, responseTypes,
  tokenEndpointAuthMethod, skipConsent, createdAt, updatedAt)
VALUES ('vesper', 'vesper', 'Vesper',
  '"[\"https://noted-this.date/api/auth/callback/my-auth\"]"',
  '"[\"openid\",\"profile\",\"email\"]"', '"[\"authorization_code\"]"', '"[\"code\"]"',
  'none', 1, unixepoch() * 1000, unixepoch() * 1000);
```
