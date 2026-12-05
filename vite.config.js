import { defineConfig } from "vite-plus";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
    overrides: [
      {
        files: ["test/**/*.js", "server/test/**/*.js", "tests-vitest/**/*.js"],
        rules: { "typescript/no-floating-promises": "off" },
      },
    ],
  },
  test: {
    environment: "happy-dom",
    include: ["tests-vitest/**/*.test.js"],
    passWithNoTests: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const modulePath = id.replaceAll("\\", "/");
          if (modulePath.endsWith("/src/data/villagers.json")) {
            return "villager-data";
          }
        },
      },
    },
  },
});
