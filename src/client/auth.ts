import { apiKeyClient } from "@better-auth/api-key/client";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "void/client";

export const auth = createAuthClient({
  basePath: "/api/auth",
  plugins: [passkeyClient(), oauthProviderClient(), apiKeyClient()],
});
