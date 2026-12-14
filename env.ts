import { defineEnv, string } from "void/env";

export default defineEnv({
  AUTH_GITHUB_CLIENT_ID: string().default(""),
  AUTH_GITHUB_CLIENT_SECRET: string().default(""),
  AUTH_GOOGLE_CLIENT_ID: string().default(""),
  AUTH_GOOGLE_CLIENT_SECRET: string().default(""),
});
