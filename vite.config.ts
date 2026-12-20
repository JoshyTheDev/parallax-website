import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
// The site is served from the GitHub Pages project path, so development and preview use the same base as the
// build. Set SITE_BASE to change it (for example SITE_BASE=/ for a custom domain).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "SITE_");
  return {
    base: env.SITE_BASE ?? "/parallax/",
    plugins: [react()],
    server: { host: "127.0.0.1", port: 4173, strictPort: true },
    preview: { host: "127.0.0.1", port: 4173, strictPort: true },
    build: {
      rollupOptions: {
        input: {
          home: "index.html",
          install: "get-started.html",
        },
      },
    },
  };
});
