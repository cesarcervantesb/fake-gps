import { defineConfig } from "vite";
import { resolve } from "node:path";

const root = import.meta.dirname;

export default defineConfig({
  appType: "mpa",
  base: "/",
  publicDir: "public",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2020",
    rollupOptions: {
      input: {
        home: resolve(root, "index.html"),
        landingEs: resolve(root, "es/index.html"),
        landingEn: resolve(root, "en/index.html"),
        privacyLegacy: resolve(root, "aviso_privacidad.html"),
        privacyEs: resolve(root, "es/aviso_privacidad.html"),
        privacyEn: resolve(root, "en/privacy-policy.html"),
        notFound: resolve(root, "404.html"),
      },
    },
  },
  server: {
    open: "/",
  },
});
