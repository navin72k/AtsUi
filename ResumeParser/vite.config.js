import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import ServerConfig from './ServierConfig/ServierConfig.json'
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: ServerConfig.server.proxyTarget,
        changeOrigin: true,
        secure: false,
        // No rewrite needed — /api/V1/... maps directly on the server
      },
      '/InterviewSchedule': {
        target: ServerConfig.server.proxyTarget,
        changeOrigin: true,
        secure: false,
      },
      '/JobApplication': {
        target: ServerConfig.server.proxyTarget,
        changeOrigin: true,
        secure: false,
      },
    }
  }
})
