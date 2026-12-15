import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages liefert die App unter https://<user>.github.io/BrainGuide/ aus.
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0') },
  base: '/BrainGuide/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'BrainGuide',
        short_name: 'BrainGuide',
        description: 'Deine persönliche Lern-App',
        lang: 'de',
        start_url: '/BrainGuide/',
        scope: '/BrainGuide/',
        display: 'standalone',
        background_color: '#E63946',
        theme_color: '#E63946',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Lerninhalte sollen auch offline verfügbar sein, aber Updates schnell ankommen.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/content/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'brainguide-content' },
          },
        ],
      },
    }),
  ],
})
