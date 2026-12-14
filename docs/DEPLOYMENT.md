# Deployment

The Worker `my-auth` serves `auth.yiming1234.cn` and deploys from `main` through Workers Builds. `void deploy`
applies `db/migrations`. Passkeys are bound to the host, so the domain must not change.

## Secrets

`BETTER_AUTH_SECRET`, `AUTH_GITHUB_CLIENT_ID`, `AUTH_GITHUB_CLIENT_SECRET`, `AUTH_GOOGLE_CLIENT_ID` and
`AUTH_GOOGLE_CLIENT_SECRET`. Provider callbacks are `<origin>/api/auth/callback/github` and `/google`. Locally they
go in `.env`; without them only passkeys sign in.

## Clients

Discovery is at `/.well-known/openid-configuration`. There is no registration endpoint: a client is a row in
`oauthClient`, and its list columns hold a JSON array encoded once more as a string. A first-party app is a public
PKCE client that skips consent:

```sql
INSERT INTO oauthClient (id, clientId, name, redirectUris, scopes, grantTypes, responseTypes,
  tokenEndpointAuthMethod, skipConsent, createdAt, updatedAt)
VALUES ('vesper', 'vesper', 'Vesper',
  '"[\"https://noted-this.date/api/auth/callback/my-auth\"]"',
  '"[\"openid\",\"profile\",\"email\"]"', '"[\"authorization_code\"]"', '"[\"code\"]"',
  'none', 1, unixepoch() * 1000, unixepoch() * 1000);
```
