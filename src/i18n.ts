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
  "scope.entries:create": "Write new records",
  "scope.entries:read": "Read your records",
  "scope.entries:update": "Edit your records",
  "scope.entries:delete": "Delete your records",
  "scope.photos:create": "Upload photos",
  "scope.photos:read": "See your photos",
  "scope.tags:read": "See your tags",
  "scope.tags:update": "Edit your tags",
  "tokens.title": "Personal tokens",
  "tokens.none": "No tokens yet.",
  "tokens.name": "Name",
  "tokens.resource": "Service",
  "tokens.create": "Create token",
  "tokens.once": "Copy it now; it won't be shown again.",
  "tokens.revoke": "Revoke",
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
  "scope.entries:create": "新建记录",
  "scope.entries:read": "读取你的记录",
  "scope.entries:update": "修改你的记录",
  "scope.entries:delete": "删除你的记录",
  "scope.photos:create": "上传照片",
  "scope.photos:read": "查看你的照片",
  "scope.tags:read": "查看你的标签",
  "scope.tags:update": "修改你的标签",
  "tokens.title": "个人 token",
  "tokens.none": "还没有 token。",
  "tokens.name": "名称",
  "tokens.resource": "服务",
  "tokens.create": "创建 token",
  "tokens.once": "现在复制，之后不会再显示。",
  "tokens.revoke": "撤销",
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

type Scope = MessageKey extends infer Key
  ? Key extends `scope.${infer Name}`
    ? Name
    : never
  : never;

export const isScope = (scope: string): scope is Scope => `scope.${scope}` in en;
