import { defineConfig } from "void/config";

export default defineConfig({
  routing: {
    typedRoutes: true,
    headers: {
      "/*": [
        "X-Content-Type-Options: nosniff",
        "X-Frame-Options: DENY",
        "Referrer-Policy: strict-origin-when-cross-origin",
      ],
    },
  },
  head: {
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
    ],
    link: [{ rel: "icon", type: "image/png", href: "/avatar.png" }],
  },
  worker: {
    compatibility_date: "2026-11-01",
    compatibility_flags: ["nodejs_compat"],
  },
  cloudflare: {
    name: "my-auth",
    d1_databases: [{ binding: "DB", database_name: "my-auth" }],
    workers_dev: false,
    preview_urls: false,
    placement: { mode: "smart" },
    observability: {
      enabled: true,
      redact_query_string: true,
      logs: { invocation_logs: false },
      traces: { enabled: true },
      issues: { enabled: true },
    },
    routes: [{ pattern: "auth.yiming1234.cn", custom_domain: true }],
  },
});
