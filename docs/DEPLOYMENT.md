# Deployment

The Worker `my-auth` serves `auth.yiming1234.cn` and deploys from `main` through Workers Builds. `void deploy`
applies `db/migrations`. Passkeys are bound to the host, so the domain must not change.

## Secrets

`BETTER_AUTH_SECRET`, `AUTH_GITHUB_CLIENT_ID`, `AUTH_GITHUB_CLIENT_SECRET`, `AUTH_GOOGLE_CLIENT_ID` and
`AUTH_GOOGLE_CLIENT_SECRET`. Provider callbacks are `<origin>/api/auth/callback/github` and `/google`. Locally they
go in `.env`; without them only passkeys sign in.

## Clients

Discovery is at `/.well-known/openid-configuration`. Protected resources are `RESOURCES` in `auth.ts`; a token
request with `resource=<one of them>` returns a JWT whose `aud` is that resource, and resources verify it locally
against `/api/auth/jwks`. Other clients, such as MCP hosts, register themselves at the registration endpoint without
credentials and always see the consent page; plain-http redirects are accepted only on loopback hosts.

Personal tokens are better-auth API keys with the prefix `mat_`, made on the account page for one resource with all
its scopes (`permissions` maps the resource to them). A resource checks one with `POST /api/tokens/verify`
(`{ token, resource }`), which answers `{ sub, scope, name }` or 401.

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
