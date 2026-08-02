import { resolve } from "path";
import { defineConfig } from "vite";

export default defineConfig({
  server: {
    watch: {
      ignored: ["**/*.jpeg", "**/*.jpg"],
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        archive: resolve(__dirname, "archive.html"),
        processArchive: resolve(__dirname, "process-archive.html"),
        concepts: resolve(__dirname, "concepts.html"),
        methods: resolve(__dirname, "methods.html"),
        outline: resolve(__dirname, "project-outline.html"),
        community: resolve(__dirname, "community-of-practice.html"),
        lineage: resolve(__dirname, "historical-lineage.html"),
      },
    },
  },
});
