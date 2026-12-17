/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";

// base relativa: funciona en GitHub Pages (usuario.github.io/repo/) y en cualquier dominio.
export default defineConfig({
  base: "./",
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["img/icons/*.png", "og-image.jpg"],
      manifest: {
        name: "Tempus · Cinco pronósticos, una decisión",
        short_name: "Tempus",
        description: "Compara cinco fuentes meteorológicas para la montaña y la ciudad.",
        lang: "es",
        theme_color: "#3A7CA5",
        background_color: "#F6F4EF",
        display: "standalone",
        start_url: ".",
        icons: [
          { src: "img/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "img/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "img/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,webp,png,svg,woff2}"],
        // Los paisajes grandes se cachean al usarse, no en la instalación.
        globIgnores: ["**/landscapes/*[!m].webp"],
        runtimeCaching: [
          {
            // Pronósticos: red primero, caché si no hay cobertura.
            urlPattern: ({ url }) =>
              /open-meteo\.com|api\.met\.no|opendata\.aemet\.es|openweathermap\.org/.test(url.hostname),
            handler: "NetworkFirst",
            options: {
              cacheName: "forecasts",
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 2 },
            },
          },
          {
            urlPattern: ({ url }) => /tile\.opentopomap\.org|basemaps\.cartocdn\.com/.test(url.hostname),
            handler: "CacheFirst",
            options: {
              cacheName: "map-tiles",
              expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes("/landscapes/"),
            handler: "CacheFirst",
            options: { cacheName: "landscapes", expiration: { maxEntries: 20 } },
          },
        ],
      },
    }),
  ],
  build: { chunkSizeWarningLimit: 1200 },
  worker: { format: "es" },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
