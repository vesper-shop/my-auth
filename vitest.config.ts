import { defineConfig } from "vite-plus";

export default defineConfig({
  test: {
    include: ["src/**/__test__/*.test.ts"],
    coverage: {
      include: ["src/**/*.ts"],
      exclude: ["**/*.d.ts", "**/__test__/**"],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
