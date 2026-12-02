import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(() => {
  const isDesktopBuild = Boolean(process.env.TAURI_ENV_PLATFORM);

  return {
    base: "./",
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (/\/node_modules\/(nerdamer|decimal\.js)\//.test(id)) return "symbolic-math";
          }
        }
      }
    },
    server: {
      port: 5173,
      strictPort: true
    },
    plugins: isDesktopBuild
      ? []
      : [
          VitePWA({
            registerType: "autoUpdate",
            includeAssets: ["favicon.ico", "icon-192.png", "icon-512.png", "third-party-licenses.txt"],
            manifest: {
              name: "Funktionswerttrainer",
              short_name: "Funktionstrainer",
              description: "Übungsanwendung zur Berechnung von Funktionswerten",
              theme_color: "#f4f0e8",
              background_color: "#f4f0e8",
              display: "standalone",
              start_url: "/",
              lang: "de",
              icons: [
                {
                  src: "icon-192.png",
                  sizes: "192x192",
                  type: "image/png"
                },
                {
                  src: "icon-512.png",
                  sizes: "512x512",
                  type: "image/png"
                },
                {
                  src: "icon-512.png",
                  sizes: "512x512",
                  type: "image/png",
                  purpose: "maskable"
                }
              ]
            }
          })
        ]
  };
});
