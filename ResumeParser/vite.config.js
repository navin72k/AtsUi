import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'https://192.168.1.70',
        changeOrigin: true,
        secure: false,
        // No rewrite needed — /api/V1/... maps directly on the server
      }
    }
  }
})
