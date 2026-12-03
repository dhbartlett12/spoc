import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: { port: 4179, host: "0.0.0.0", strictPort: true },
  preview: { port: 4179, host: "0.0.0.0", strictPort: true },
});
