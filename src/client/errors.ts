import type { MessageKey } from "../i18n.ts";

const CANCELLED = new Set([
  "AUTH_CANCELLED",
  "ERROR_CEREMONY_ABORTED",
  "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",
]);

export function failureKey(failure: object): MessageKey {
  const code = "code" in failure && typeof failure.code === "string" ? failure.code : "";
  const error = "error" in failure && typeof failure.error === "string" ? failure.error : "";
  if (error === "wrong_code") return "claim.wrong";
  if (error === "claim_expired") return "claim.expired";
  if (CANCELLED.has(code)) return "passkey.cancelled";
  if (code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") return "passkey.exists";
  return "error.generic";
}
