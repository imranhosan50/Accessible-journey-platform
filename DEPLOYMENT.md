# ClearPath deployment guide (Render)

This is a **deployment runbook**, not a record of a completed deployment. No deployment has been performed or verified here. You must deploy it yourself and test the live service.

Render hosts ClearPath as **one Web Service**: a single Node process runs the Express API and serves the Vite build from `client/dist`, including the SPA fallback. There is no separate frontend service and no separate database service in this repository.

---

## 1. What you need first

- A Render account connected to the Git host containing this repository (GitHub, GitLab or Bitbucket).
- The repo pushed to the branch you want to deploy (for example `main`).
- Node **22** — pinned in `.nvmrc`. If your Render service shows another version, set `NODE_VERSION=22` in Render's Environment tab.
- A MongoDB URI (MongoDB Atlas or self-hosted) for real persistence. Production refuses to start without `MONGODB_URI` unless `ALLOW_JSON_STORE=true` is explicitly set for a temporary single-instance preview.
- A strong, unique `JWT_SECRET` (at least 32 characters, and no words such as `change-me`, `replace-with`, `example` or `your-secret`). Generate one locally:

  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

  Never commit the generated value or a real `.env` file.

---

## 2. Create the service in Render (manual steps)

1. In the Render dashboard, choose **New + → Web Service**.
2. **Connect the repository** that contains this project and select the branch to deploy.
3. Leave **Root Directory** at the repository root (the npm workspaces are defined in the root `package.json`).
4. Set the exact commands:

   | Field | Value |
   | --- | --- |
   | Runtime | `Node` |
   | Plan | `Free` or `Starter` |
   | Build Command | `npm install && npm run build` |
   | Start Command | `npm start` |
   | Health Check Path | `/api/health` |

   `npm install` installs all workspaces; `npm run build` runs `npm run build -w client` and produces `client/dist`; `npm start` runs `npm run start -w server`. The server listens on `process.env.PORT`, which Render supplies automatically — do not hard-code `4000` in production.

5. Add the environment variables in section 3 before/while creating the service.
6. Click **Create Web Service** and wait for the build and deploy to finish. Watch the logs for errors.

> An optional [`render.yaml`](render.yaml) Blueprint is included with the same settings. If you use **New + → Blueprint** instead, Render will still require you to fill in the secret values during setup. Do not commit filled-in secrets to the Blueprint.

---

## 3. Environment variables

Set these in the Render service's **Environment** tab. Values shown as placeholders must be replaced.

| Variable | Value | Why |
| --- | --- | --- |
| `NODE_ENV` | `production` | Enables production validation in `server/src/config/env.js`. |
| `NODE_VERSION` | `22` | Only if Render is not using `.nvmrc`. |
| `PORT` | Leave unset | Render injects it; the app reads `process.env.PORT`. |
| `TRUST_PROXY` | `1` | Express must trust Render's TLS-terminating proxy for client IP/rate limiting. |
| `CLIENT_URL` | `https://<your-real-render-url>` | Explicit allowed browser origin(s). **No wildcards.** Replace after Render gives you the URL; add more origins comma-separated if you also use a custom domain. |
| `JWT_SECRET` | A unique random value, ≥32 chars | Required in production. Placeholder words are rejected and the process will exit. |
| `JWT_EXPIRES_IN` | `7d` | Optional token lifetime. |
| `MONGODB_URI` | Your real Atlas/self-hosted URI | Required in production for persistence. |
| `ALLOW_JSON_STORE` | `false` | Set to `true` **only** for a temporary single-instance preview without MongoDB. Not durable. |
| `VITE_API_URL` | *empty string* | Same-origin deployment (API and client on one service). Vite reads this at **build time**. Set a full API URL only for a split client/API deployment, and then also add the client origin to `CLIENT_URL`. |

### Optional integrations

These are **not enabled** without real credentials. Blank values are honest "unavailable" states; do not claim they work.

| Variable | Notes |
| --- | --- |
| `GOOGLE_MAPS_API_KEY` | Server-side Directions/Geocoding key. Restrict by server IP. |
| `GOOGLE_MAPS_BROWSER_KEY` | Browser JS key, restricted by HTTP referrer to your **real** Render URL. Public by design; never put the server key in the client. |
| `OPENWEATHERMAP_API_KEY` | Enables live current weather and forecast. Standard tier is enough for those endpoints. |
| `OPENWEATHERMAP_ONECALL_ENABLED` | `true` only if your plan supports One Call alerts. |
| `AI_PROVIDER` / `AI_API_URL` / `AI_API_KEY` | Generic image-analysis adapter. The UI stays disabled until a real provider is configured and tested. |
| `VOICE_PROVIDER` | Reserved marker; browser Web Speech API still works where supported. |
| `WEB_PUSH_PUBLIC_KEY` | VAPID public key for subscription UI. Delivery also needs a server-side sender. |
| `UPLOAD_DIR` | Defaults to `server/uploads`. See persistence note below. |
| `MAX_PHOTO_BYTES` | Defaults to `5242880` (5 MB). |

---

## 4. Deploy, then set the real URL

1. Render does **not** provide a URL before the first deploy. After the service is live, copy the exact generated URL from the Render dashboard (it looks like `https://<service-name>.onrender.com`). **Do not invent or assume a URL.**
2. Return to **Environment**, set `CLIENT_URL` to that exact URL (with no trailing slash), and also set the browser Maps key's referrer restriction to that domain if you use Maps.
3. Save and let Render redeploy/restart. The service reads `CLIENT_URL` at startup. If you used the Blueprint, update the placeholder in `render.yaml` too, otherwise a later Blueprint apply can overwrite the dashboard value.
4. Confirm the app at the generated URL and at `/api/health`. A failed health check usually means the process exited because of production env validation (weak `JWT_SECRET`, or neither `MONGODB_URI` nor `ALLOW_JSON_STORE=true`).

---

## 5. Verify manually on the live URL

Replace `<your-real-render-url>` with the URL Render generated.

```bash
curl https://<your-real-render-url>/api/health
# Expect: {"status":"ok","service":"ClearPath API","time":"..."}
```

Then in a browser:

- Load the home page; confirm the client shell and dashboard render (this proves `client/dist` is served by the same process).
- Open a nested route directly and reload it (for example a dashboard section) to exercise the SPA fallback.
- Check `/api/config`: integrations should be labelled unavailable unless you supplied real keys.
- Register/sign in and submit a report to confirm auth and persistence work against your MongoDB.
- Confirm HTTPS so browser geolocation, service workers and push permission prompts can work.

Do not treat these as verified until you have actually run them against your deployed service.

---

## 6. Optional local production smoke test

You can rehearse the production build locally before deploying. Production env validation still applies, so set the same required variables in your local `.env` first.

```bash
npm run build && npm start   # terminal 1 — leave this running
npm run smoke                # terminal 2
```

This is often shorthand-written as `npm run build && npm start && npm run smoke`, but `npm start` is a long-running server, so the smoke command needs a second terminal. By default the smoke test targets `http://localhost:4000/api`; override with `API_BASE` if your local port differs. It **creates test data** (a smoke user and a pending report), so only run it against a disposable database, not a production instance.

---

## 7. Storage and persistence limits

- Render's filesystem is **ephemeral**. Files written to `server/uploads` (the default `UPLOAD_DIR`) disappear on restart/redeploy and are not shared between instances. Photos are therefore temporary.
- Durable photo storage requires a mounted persistent disk with `UPLOAD_DIR` pointed at it, or an object storage adapter (for example S3-compatible storage). Neither is configured by this repository.
- The JSON repository fallback is single-instance, non-durable development storage. Use MongoDB in production, except for a deliberate temporary preview with `ALLOW_JSON_STORE=true`.
- On the Free plan the service may sleep when idle, so the first request after inactivity can be slow. Starter avoids that behaviour.

---

## 8. Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Process exits immediately with "Refusing to start with an unsafe production configuration" | `JWT_SECRET` is missing/weak/placeholder-like, or both `MONGODB_URI` and `ALLOW_JSON_STORE=true` are absent. |
| Browser says CORS blocked / login fails | `CLIENT_URL` still has the placeholder or a wildcard; set it to the exact live origin and redeploy. |
| API works but pages 404 | Build did not produce `client/dist` — check the build command is `npm install && npm run build` and the build logs. |
| API calls go to the wrong host | `VITE_API_URL` was set for a split deployment; leave it empty for this single-service setup and rebuild. |
| Maps/weather/AI show unavailable | Real keys are not configured; the app is designed to say so rather than fabricate data. |
| Health check fails | Service is not listening on Render's `PORT`, or it crashed on startup for one of the reasons above. |
