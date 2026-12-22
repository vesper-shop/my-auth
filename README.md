# my-auth

A personal sign-in gateway at [auth.yiming1234.cn](https://auth.yiming1234.cn). Sign in with GitHub, Google or a
passkey; apps sign in through it over OpenID Connect, and it is the one authorization server for every project's
API: tokens are JWTs bound to one resource (`aud`), which each resource verifies against `/api/auth/jwks`. Personal
apps (my-blog, my-memos) get tokens for the owner only; Vesper is open to every user. Personal tokens (`mat_…`) are
for services that call Vesper unattended, with the scopes you tick. Agents without a browser can register for Vesper. It holds identity and grants, never app data.

```bash
pnpm install
pnpm dev   # http://localhost:5174/
pnpm test
pnpm e2e
pnpm perf  # Lighthouse budgets on the live site; needs the global lhci (npm:@lhci/cli)
```

Docs: [Deployment](docs/DEPLOYMENT.md).
