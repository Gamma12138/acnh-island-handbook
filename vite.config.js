import { defineConfig } from "vite";

export default defineConfig({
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
