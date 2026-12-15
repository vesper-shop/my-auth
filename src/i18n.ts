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
  "signIn.or": "Or",
  "account.passkeys": "Passkeys",
  "account.passkeysHint": "Sign in with Face ID, a fingerprint or your password manager.",
  "account.noPasskeys": "No passkeys yet.",
  "account.addPasskey": "Add passkey",
  "account.methods": "Sign-in methods",
  "account.methodsHint": "Accounts you can sign in with.",
  "account.linked": "Linked",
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
  "tokens.listHint": "For scripts and services that call Vesper without you.",
  "tokens.none": "No tokens yet.",
  "tokens.name": "Name",
  "tokens.create": "Create token",
  "tokens.once": "Copy it now; it won't be shown again.",
  "tokens.revoke": "Revoke",
  "tokens.new": "New token",
  "tokens.hint": "Lets a script or service use Vesper with only the permissions you tick.",
  "tokens.scopes": "Permissions",
  "tokens.copy": "Copy",
  "tokens.copied": "Copied",
  "tokens.done": "Done",
  "passkey.name": "Name, e.g. MacBook",
  "passkey.hint":
    "Your device asks you to confirm with Face ID, a fingerprint or your password manager.",
  "passkey.create": "Create passkey",
  "passkey.cancelled": "The passkey prompt was cancelled or timed out. Try again.",
  "passkey.exists": "This device already has a passkey for this account.",
  "error.generic": "Something went wrong. Try again.",
  "toast.passkeyAdded": "Passkey added.",
  "toast.passkeyRemoved": "Passkey removed.",
  "toast.tokenRevoked": "Token revoked.",
  "toast.unlinked": "{provider} unlinked.",
  "dialog.cancel": "Cancel",
  "confirm.removePasskey": "Remove this passkey?",
  "confirm.removePasskeyBody": "You won't be able to sign in with {name} anymore.",
  "confirm.revokeToken": "Revoke this token?",
  "confirm.revokeTokenBody": "Anything using {name} stops working at once.",
  "confirm.unlink": "Unlink {provider}?",
  "confirm.unlinkBody": "You can link it again later.",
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
  "signIn.or": "或",
  "account.passkeys": "Passkey",
  "account.passkeysHint": "用面容、指纹或密码管理器登录，不需要密码。",
  "account.noPasskeys": "还没有 passkey。",
  "account.addPasskey": "添加 passkey",
  "account.methods": "登录方式",
  "account.methodsHint": "可以用来登录的第三方账号。",
  "account.linked": "已绑定",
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
  "tokens.listHint": "给在你不在场时调用 Vesper 的脚本和服务使用。",
  "tokens.none": "还没有 token。",
  "tokens.name": "名称",
  "tokens.create": "创建 token",
  "tokens.once": "现在复制，之后不会再显示。",
  "tokens.revoke": "撤销",
  "tokens.new": "新建 token",
  "tokens.hint": "让脚本或服务使用 Vesper，只带你勾选的权限。",
  "tokens.scopes": "权限",
  "tokens.copy": "复制",
  "tokens.copied": "已复制",
  "tokens.done": "完成",
  "passkey.name": "名称，例如 MacBook",
  "passkey.hint": "设备会请你用面容、指纹或密码管理器确认。",
  "passkey.create": "创建 passkey",
  "passkey.cancelled": "passkey 操作已取消或超时，请重试。",
  "passkey.exists": "这台设备上已经有这个账号的 passkey。",
  "error.generic": "出错了，请重试。",
  "toast.passkeyAdded": "已添加 passkey。",
  "toast.passkeyRemoved": "已移除 passkey。",
  "toast.tokenRevoked": "已撤销 token。",
  "toast.unlinked": "已解绑 {provider}。",
  "dialog.cancel": "取消",
  "confirm.removePasskey": "移除这个 passkey？",
  "confirm.removePasskeyBody": "之后不能再用「{name}」登录。",
  "confirm.revokeToken": "撤销这个 token？",
  "confirm.revokeTokenBody": "使用「{name}」的应用会立刻失效。",
  "confirm.unlink": "解绑 {provider}？",
  "confirm.unlinkBody": "之后可以重新绑定。",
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

export type Scope = MessageKey extends infer Key
  ? Key extends `scope.${infer Name}`
    ? Name
    : never
  : never;

export const isScope = (scope: string): scope is Scope => `scope.${scope}` in en;
