import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ServerConfig from './ServierConfig/ServierConfig.json'

const configPath = fileURLToPath(new URL('./ServierConfig/ServierConfig.json', import.meta.url))
const CONFIG_URL = '/ServierConfig.json'

// Keeps ServierConfig.json a real, editable file instead of letting Vite inline
// it into the bundle: served fresh on every dev request, copied verbatim into
// dist/ on build so it can be edited at deploy time without a rebuild.
function serverConfigFile() {
  return {
    name: 'server-config-file',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== CONFIG_URL) return next()
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(readFileSync(configPath, 'utf-8'))
      })
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'ServierConfig.json',
        source: readFileSync(configPath, 'utf-8'),
      })
    },
  }
}

const backend = {
  target: ServerConfig.server.proxyTarget,
  changeOrigin: true,
  secure: false,
}

// Every root path used by ServierConfig.json's endpoints. Requests go to this
// origin and are forwarded from here, so the browser never makes a
// cross-origin call and CORS does not come into play. In production IIS does
// the same job — see public/web.config.
// No rewrite needed — /api/V1/... maps directly on the server.
const proxy = {
  '/api': backend,
  '/InterviewSchedule': backend,
  '/JobApplication': backend,
}

// In production the API is an IIS child application mounted at a path on the
// same site (api.baseURL, e.g. "/AtsBackend"), which is what keeps the app
// same-origin. Dev has no such mount, so forward that prefix to proxyTarget and
// strip it on the way through. This lets one ServierConfig.json work unchanged
// in both places, instead of needing a hand edit after every deploy.
const mountPath = ServerConfig.api.baseURL
if (mountPath && mountPath.startsWith('/')) {
  proxy[mountPath] = {
    ...backend,
    rewrite: (path) => path.slice(mountPath.length) || '/',
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), serverConfigFile()],
  server: { proxy },
  // `vite preview` serves the real build; proxying here too means a production
  // bundle can be checked locally without CORS errors masking real problems.
  preview: { proxy },
})
