# my-auth

A personal sign-in gateway at [auth.yiming1234.cn](https://auth.yiming1234.cn). Sign in with GitHub, Google or a
passkey; apps sign in through it over OpenID Connect, and it is the one authorization server for every project's
API: tokens are JWTs bound to one resource (`aud`), which each resource verifies against `/api/auth/jwks`. Personal
tokens (`mat_…`) are made on the account page for one resource. It holds identity and grants, never app data.

```bash
pnpm install
pnpm dev   # http://localhost:5174/
pnpm e2e
```

Docs: [Deployment](docs/DEPLOYMENT.md).
