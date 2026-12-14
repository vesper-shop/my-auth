const en = {
  brand: "Personal sign-in",
  "signIn.title": "Sign in",
  "signIn.continueTo": "Continue to {client}",
  "signIn.lede": "One account for all my apps.",
  "signIn.passkey": "Sign in with passkey",
  "signIn.with": "Continue with {provider}",
  "signIn.exists":
    "This {provider} account isn't linked yet. Sign in another way, then link it here.",
  "signIn.failed": "Sign-in failed. Try again.",
  "account.passkeys": "Passkeys",
  "account.noPasskeys": "No passkeys yet.",
  "account.addPasskey": "Add passkey",
  "account.methods": "Sign-in methods",
  "account.link": "Link",
  "account.unlink": "Unlink",
  "account.remove": "Remove",
  "account.signOut": "Sign out",
  "consent.title": "Authorize access",
  "consent.lede": "{client} asks for:",
  "consent.allow": "Allow",
  "consent.deny": "Deny",
  "consent.failed": "Couldn't answer the request. Try again.",
  "scope.openid": "Confirm who you are",
  "scope.profile": "Your name and avatar",
  "scope.email": "Your email address",
  "scope.offline_access": "Stay signed in",
};

const zhCN: typeof en = {
  brand: "个人统一登录",
  "signIn.title": "登录",
  "signIn.continueTo": "继续前往 {client}",
  "signIn.lede": "我的所有应用共用一个账号。",
  "signIn.passkey": "使用 passkey 登录",
  "signIn.with": "使用 {provider} 登录",
  "signIn.exists": "这个 {provider} 账号还没有绑定。请先用其他方式登录，再在这里绑定。",
  "signIn.failed": "登录失败，请重试。",
  "account.passkeys": "Passkey",
  "account.noPasskeys": "还没有 passkey。",
  "account.addPasskey": "添加 passkey",
  "account.methods": "登录方式",
  "account.link": "绑定",
  "account.unlink": "解绑",
  "account.remove": "移除",
  "account.signOut": "退出登录",
  "consent.title": "授权访问",
  "consent.lede": "{client} 请求：",
  "consent.allow": "允许",
  "consent.deny": "拒绝",
  "consent.failed": "无法完成授权，请重试。",
  "scope.openid": "确认你的身份",
  "scope.profile": "你的名字和头像",
  "scope.email": "你的邮箱地址",
  "scope.offline_access": "保持登录",
};

export type MessageKey = keyof typeof en;
export type Locale = "zh-CN" | "en";

const MESSAGES: Record<Locale, Record<MessageKey, string>> = { "zh-CN": zhCN, en };

export function negotiate(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return "zh-CN";
  for (const part of acceptLanguage.split(",")) {
    const tag = part.split(";")[0]!.trim().toLowerCase();
    if (tag.startsWith("zh")) return "zh-CN";
    if (tag.startsWith("en")) return "en";
  }
  return "zh-CN";
}

export function translator(locale: Locale) {
  return (key: MessageKey, params?: Record<string, string>) =>
    MESSAGES[locale][key].replace(/\{(\w+)\}/g, (_, name: string) => {
      if (!params || !(name in params)) throw new Error(`Missing "${name}" for message ${key}.`);
      return params[name]!;
    });
}

export const isScope = (
  scope: string,
): scope is "openid" | "profile" | "email" | "offline_access" => `scope.${scope}` in en;
