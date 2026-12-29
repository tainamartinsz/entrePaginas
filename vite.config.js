import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
// mesmo endereço sempre: os dados do navegador pertencem a ele
const host = { port: 5173, strictPort: true };
export default {
  server: host,
  preview: host,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'] },
      manifest: {
        name: 'Entre Páginas',
        short_name: 'Entre Páginas',
        lang: 'pt-BR',
        display: 'standalone',
        start_url: '/',
        theme_color: '#1D1D1B',
        background_color: '#FFFFFF',
        icons: [192, 512].map((n) => ({
          src: `icon-${n}.png`,
          sizes: `${n}x${n}`,
          type: 'image/png'
        }))
      }
    })
  ]
};
