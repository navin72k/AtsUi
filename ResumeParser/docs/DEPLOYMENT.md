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

## API mounted as a child application (current setup)

The API runs as an IIS application nested inside the UI site:

```
Site AtsUI            physical: C:\inetpub\wwwroot\AtsUI\dist      URL: /
  └─ app AtsBackend   physical: C:\inetpub\wwwroot\AtsUI\MiddleWare  URL: /AtsBackend
```

UI and API share one origin and one port, so **no proxy, no ARR and no CORS
configuration are involved at all**. Point the app at the backend by setting
its URL path in the deployed `ServierConfig.json`:

```json
"api": { "baseURL": "/AtsBackend", ... }
```

Edit that on the server and reload — no rebuild. Requests then resolve as
`/AtsBackend` + `/api/V1/Authentication/Token`.

Two things to get right:

- **Use the application ALIAS, not the folder name.** The URL path is
  `/AtsBackend` (what IIS Manager shows in the tree). `MiddleWare` is only the
  physical folder and means nothing to the browser. Confirm the alias with
  `Get-WebApplication`.
- **`server.proxyTarget` is not the setting to change.** It is read only by
  `vite.config.js` for the local dev proxy and has no effect on IIS. It must
  stay an absolute URL; setting it to a relative value like `"MiddleWare"`
  makes every dev request fail with `502` and
  `getaddrinfo ENOTFOUND base.invalid`.

`dist/web.config` must also keep the `SkipBackend` rule ahead of
`SpaFallback`. Rewrite rules are inherited by child applications, so without it
the SPA fallback captures `/AtsBackend/...` calls and returns `index.html`
instead of letting the API answer.

`api.baseURL` is committed as `/AtsBackend` and works in **both** dev and
production, so there is nothing to edit after a deploy:

- **Production** — `/AtsBackend` is a real path on the same site, so the request
  is same-origin and IIS routes it to the API application.
- **Dev** — there is no such mount, so `vite.config.js` proxies that prefix to
  `server.proxyTarget` and strips it on the way through.

This matters because `dist/` is wiped on every build. Hand-editing
`dist/ServierConfig.json` and then rebuilding or redeploying silently reverts
it, which looks exactly like the config "not taking effect".

If the API is ever mounted under a different alias, change `api.baseURL` and
the `SkipBackend` rule in `public/web.config` together — they must match.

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

## Troubleshooting

### `ERR_UNSAFE_PORT` in the browser

The site is bound to a port Chrome and Edge refuse to connect to. Port 123
(NTP) is one of them; so are 87, 95, 101, 110, 143, 465, 587, 993, 995 and
6000. The request never reaches IIS. Rebind the site to 8080, 5000 or 80.

### `HTTP 500.19` with error code `0x8007000d`

IIS does not recognise a section in `web.config` — almost always `<rewrite>`,
because the **URL Rewrite module is not installed**. The Config Source box
shows `-1:` / `0:` rather than an offending line, which distinguishes this from
a genuine XML error.

Install URL Rewrite and ARR (see above), then `iisreset`. Confirm with:

```powershell
Get-WebGlobalModule | Where-Object Name -match 'Rewrite|ApplicationRequestRouting'
```

To get the app loading before the modules are installed, copy
`docs/iis/web.config.no-rewrite.xml` over `dist\web.config` as a stopgap. It
drops the API proxy entirely and serves client-side routes with a 404 status,
so it is for verification only.

### `HTTP 500.19` with error code `0x80070021`

A configuration section is locked at server level. Unlock it on the server node
with, for example:

```
%windir%\system32\inetsrv\appcmd unlock config /section:system.webServer/httpErrors
```

### API calls return `404.4` with a physical path under `dist\api\...`

For example, requesting `/api/V1/Authentication/Token` fails with handler
`StaticFile` and physical path `C:\...\dist\api\V1\Authentication\Token`.

That physical path is the proof: the request was never proxied. IIS fell
through to the static file handler and looked for a file on disk that does not
exist. The `ApiReverseProxy` rule did not fire. In order of likelihood:

1. **ARR proxying is not enabled.** URL Rewrite can parse a rule that rewrites
   to an absolute URL, but without ARR proxy enabled it cannot perform the
   forward, and the request falls through to static handling. Check and fix:

   ```powershell
   (Get-WebConfiguration -Filter 'system.webServer/proxy' -PSPath 'MACHINE/WEBROOT/APPHOST').enabled
   & "$env:windir\system32\inetsrv\appcmd.exe" set config -section:system.webServer/proxy /enabled:"True" /commit:apphost
   iisreset
   ```

2. **The deployed `web.config` has no proxy rule** — for example the
   `docs/iis/web.config.no-rewrite.xml` stopgap is still in place, or the
   folder was deployed from a build made before `public/web.config` existed.
   Confirm the deployed file contains an `ApiReverseProxy` rule.

3. **ARR is not installed at all**, even though URL Rewrite is.

### API calls return `502.3`

ARR reached the backend but rejected its TLS certificate, or the backend is
unreachable. Proxy to an `http://` address internally, or install a trusted
certificate.

## Verifying a deployment

1. `https://your-site/ServierConfig.json` returns the JSON — if it 404s, the
   file was not copied and the app shows a "Configuration error" panel.
2. Deep-link to `https://your-site/Ats/dashboard` and refresh — should load, not
   404.
3. Sign in and confirm no CORS errors in the browser console. Any that appear
   mean requests are leaving this origin: check `api.baseURL` is `""`.
