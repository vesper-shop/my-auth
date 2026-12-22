import { describe, expect, it } from "vite-plus/test";
import { isScope, negotiate, translator } from "../i18n.ts";

describe("negotiate", () => {
  it.each([
    { header: null, locale: "zh-CN" },
    { header: "en-GB,en;q=0.9,zh;q=0.8", locale: "en" },
    { header: "fr, zh-TW;q=0.8, en;q=0.5", locale: "zh-CN" },
    { header: "fr", locale: "zh-CN" },
  ])("reads $header as $locale", ({ header, locale }) => {
    expect(negotiate(header)).toBe(locale);
  });
});

describe("translator", () => {
  it("fills placeholders per locale", () => {
    expect(translator("en")("signIn.with", { provider: "GitHub" })).toBe("Continue with GitHub");
    expect(translator("zh-CN")("signIn.with", { provider: "GitHub" })).toBe("使用 GitHub 登录");
    expect(translator("en")("signIn.title")).toBe("Sign in");
  });

  it("rejects missing placeholders", () => {
    expect(() => translator("en")("signIn.with")).toThrow('Missing "provider"');
    expect(() => translator("en")("signIn.with", { client: "Blog" })).toThrow("signIn.with");
  });
});

it("recognises described scopes", () => {
  expect(["openid", "entries:read", "entries:admin"].filter(isScope)).toEqual([
    "openid",
    "entries:read",
  ]);
});
