// Runtime application config.
//
// ServierConfig.json is NOT imported as a module — that would let Vite inline
// its values into the bundle at build time, making the deployed file impossible
// to edit. Instead it is fetched from the served file on startup and merged
// into the object exported here, so `dist/ServierConfig.json` stays editable
// per environment without a rebuild.
//
// Import this module (not the JSON) anywhere config is needed:
//   import ServerConfig from '../../config'
//
// The exported object is populated by loadServerConfig() before the app
// renders, so any read from a component, effect or handler sees real values.

const ServerConfig = {
  app: {},
  api: { endpoints: {} },
  server: { cors: {} },
  auth: {},
  permissions: [],
  logging: {},
}

let loaded = null

// An empty api.baseURL keeps every request on this origin, where the dev proxy
// (or IIS in production) forwards it to the backend and CORS never applies.
// Pointing baseURL at another host makes each call cross-origin, and because
// requests carry an Authorization header the browser sends a preflight OPTIONS
// first — which the API must be configured to answer. That failure surfaces in
// the console as an opaque CORS error, so name the cause up front.
function warnIfCrossOrigin(config) {
  const baseURL = config?.api?.baseURL
  if (!baseURL) return

  try {
    const target = new URL(baseURL, window.location.origin)
    if (target.origin !== window.location.origin) {
      console.warn(
        `[config] api.baseURL points at ${target.origin}, but this app is served from ` +
          `${window.location.origin}. Requests will be cross-origin and the API must send ` +
          `Access-Control-Allow-Origin and handle preflight OPTIONS. To avoid CORS entirely, ` +
          `set api.baseURL to "" and let the server reverse-proxy the API routes.`,
      )
    }
  } catch {
    console.warn(`[config] api.baseURL is not a valid URL: ${baseURL}`)
  }
}

export function loadServerConfig() {
  if (loaded) return loaded

  const url = `${import.meta.env.BASE_URL}ServierConfig.json`

  loaded = fetch(url, { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`${url} responded with ${response.status} ${response.statusText}`)
      }
      return response.json()
    })
    .then((config) => {
      Object.assign(ServerConfig, config)
      warnIfCrossOrigin(config)
      return ServerConfig
    })
    .catch((error) => {
      loaded = null
      throw new Error(`Application config could not be loaded: ${error.message}`)
    })

  return loaded
}

export default ServerConfig
