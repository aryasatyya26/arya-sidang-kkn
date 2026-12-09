import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  build: {
    sourcemap: false,
    assetsDir: "assets",
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 8443,
    strictPort: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 8443,
  },
});
