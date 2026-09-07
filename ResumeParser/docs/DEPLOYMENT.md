# Deploying to IIS

## Build

```
npm ci
npm run build
```

`npm ci` matters: a machine without `node_modules` fails with
`'vite' is not recognized as an internal or external command`. That is the most
common "the project won't build" report and it is not a code problem.

The build produces `dist/`:

| File                  | Purpose                                        |
| --------------------- | ---------------------------------------------- |
| `index.html`          | App shell                                      |
| `assets/*`            | Hashed JS/CSS/images, safe to cache forever     |
| `ServierConfig.json`  | **Editable config — read at runtime**           |
| `web.config`          | IIS rewrite rules (API proxy + SPA fallback)    |

Copy the whole `dist/` folder to the IIS site's physical path.

## Configuration after deployment

`ServierConfig.json` is fetched by the browser at startup, not compiled into the
bundle. Edit it directly on the server and reload the page — no rebuild, no
redeploy. Only two sections are read by the UI:

- `api.baseURL`
- `api.endpoints.*`

`app`, `auth`, `permissions`, `logging`, and `server.*` are not read by the app.
`server.proxyTarget` is used only by `vite.config.js` for the local dev proxy.
`server.cors` has never had any effect — a browser app cannot grant itself CORS
permission; only the API can (see below).

## CORS

The app is designed so CORS never applies. `api.baseURL` is `""`, so every
request goes to the origin serving the app, and the server forwards it to the
backend:

```
browser → https://your-iis-site/api/...  →  IIS rewrite  →  https://192.168.1.58/api/...
```

Because the browser only ever sees one origin, there is no preflight and no
`Access-Control-*` header requirement. This mirrors how `npm run dev` already
behaves via the Vite proxy.

**Keep `api.baseURL` empty.** Setting it to the backend host makes every call
cross-origin, and since requests carry an `Authorization: Bearer` header the
browser sends a preflight `OPTIONS` the API must answer. The app logs a console
warning naming this if it detects a cross-origin `baseURL`.

### Requirements for the proxy rule

`web.config`'s `ApiReverseProxy` rule needs two IIS modules installed:

- **URL Rewrite**
- **Application Request Routing (ARR)**

ARR proxying is off by default. Enable it once per server:

> IIS Manager → server node → *Application Request Routing Cache* →
> *Server Proxy Settings* → tick **Enable proxy**

Without this the rule returns **404.4** or **500.52** rather than proxying.

### Backend certificate

The dev proxy runs with `secure: false`, which means the backend's TLS
certificate is not trusted (self-signed or IP-based). ARR does **not** ignore
certificate errors by default and will return **502.3** when proxying to such a
host. Either install a trusted certificate on the backend, proxy to `http://`
internally, or set ARR to ignore the mismatch.

## Routing

React Router uses browser history, so `/Ats/dashboard` is not a real folder. The
`SpaFallback` rule rewrites any non-file, non-directory request to
`/index.html`. Without it, refreshing any page other than the root returns a
404 from IIS.

If the site is deployed under a sub-path (e.g. `https://host/ats/`) rather than
at the site root, also set `base: '/ats/'` in `vite.config.js` and rebuild, so
asset URLs and the `ServierConfig.json` fetch resolve correctly.

## Hosting inside the ASP.NET app instead

If `dist/` is copied into the backend's own `wwwroot`, the UI and API are
already the same origin, so no proxy is needed:

- Delete the `ApiReverseProxy` rule — the API is served by the same app.
- Do not add a second `web.config` inside `wwwroot`; let the app's existing
  configuration stand and handle SPA fallback in the pipeline instead:

```csharp
app.UseStaticFiles();
app.MapFallbackToFile("index.html");
```

- Make sure `ServierConfig.json` is still served and not aggressively cached.

## Verifying a deployment

1. `https://your-site/ServierConfig.json` returns the JSON — if it 404s, the
   file was not copied and the app shows a "Configuration error" panel.
2. Deep-link to `https://your-site/Ats/dashboard` and refresh — should load, not
   404.
3. Sign in and confirm no CORS errors in the browser console. Any that appear
   mean requests are leaving this origin: check `api.baseURL` is `""`.
