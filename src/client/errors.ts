import type { MessageKey } from "../i18n.ts";

const CANCELLED = new Set([
  "AUTH_CANCELLED",
  "ERROR_CEREMONY_ABORTED",
  "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",
]);

export function failureKey(failure: object): MessageKey {
  const code = "code" in failure && typeof failure.code === "string" ? failure.code : "";
  if (CANCELLED.has(code)) return "passkey.cancelled";
  if (code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") return "passkey.exists";
  return "error.generic";
}
