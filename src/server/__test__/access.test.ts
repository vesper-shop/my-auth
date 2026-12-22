import { describe, expect, it } from "vite-plus/test";
import { enabledProviders, socialProviders } from "../providers.ts";
import { mayUse, OWNER_ID, VESPER } from "../resources.ts";

describe("providers", () => {
  const github = { AUTH_GITHUB_CLIENT_ID: "id", AUTH_GITHUB_CLIENT_SECRET: "secret" };

  it("enables only complete credentials", () => {
    const env = { ...github, AUTH_GOOGLE_CLIENT_ID: "id", AUTH_GOOGLE_CLIENT_SECRET: "" };
    expect(enabledProviders(env)).toEqual(["github"]);
    expect(socialProviders(env)).toEqual({ github: { clientId: "id", clientSecret: "secret" } });
  });

  it("enables every configured provider", () => {
    const env = { ...github, AUTH_GOOGLE_CLIENT_ID: "gid", AUTH_GOOGLE_CLIENT_SECRET: "gsecret" };
    expect(enabledProviders(env)).toEqual(["github", "google"]);
  });
});

describe("mayUse", () => {
  it.each([
    { resource: VESPER, userId: "visitor", allowed: true },
    { resource: "https://blog.kawa.ee", userId: "visitor", allowed: false },
    { resource: "https://blog.kawa.ee", userId: OWNER_ID, allowed: true },
    { resource: "https://unknown.example", userId: OWNER_ID, allowed: false },
  ])("answers $allowed for $userId on $resource", ({ resource, userId, allowed }) => {
    expect(mayUse(resource, userId)).toBe(allowed);
  });
});
