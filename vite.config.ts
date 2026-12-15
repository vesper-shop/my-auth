import tailwindcss from "@tailwindcss/vite";
import { voidSolid } from "@void/solid/plugin";
import { voidPlugin } from "void";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [voidPlugin(), voidSolid(), tailwindcss()],
  server: { port: 5174, strictPort: true },
  environments: {
    client: { dev: { warmup: ["pages/**/*.tsx"] } },
    void_worker: {
      optimizeDeps: { entries: ["pages/**/*.tsx", "routes/**/*.ts", "middleware/*.ts", "auth.ts"] },
      dev: { warmup: ["pages/**/*.tsx", "pages/**/*.server.ts", "middleware/*.ts"] },
    },
  },
  lint: {
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: ["**/dist/**", "**/.void/**", "**/.cloudflare/**", "**/.wrangler/**"],
  },
  fmt: {
    ignorePatterns: ["**/dist/**", "**/.void/**", "**/db/migrations/**"],
  },
});
