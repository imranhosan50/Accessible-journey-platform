# ClearPath

**Navigation Without Barriers**  
**Your Journey, Your Safety.**

ClearPath is an accessible, API-driven navigation platform for wheelchair users, older people, people with visual or mobility impairments, and pedestrians. It combines preference-aware walking directions, browser GPS, live weather, community-reported road conditions, safety notices, and a researched wheelchair resource library.

> **Safety rule:** ClearPath never describes a route as safe or wheelchair accessible unless its conditions have been properly verified. Most report categories describe problems; they do not certify clear paths.

---

## Current project status

This repository contains a working, maintainable foundation — not a visual-only mockup.

| Area | Status | Notes |
| --- | --- | --- |
| Responsive web application | **Implemented** | 13 dashboard sections, light/dark mode, keyboard navigation, large touch targets, screen-reader landmarks |
| Backend and validation | **Implemented** | Express, Zod validation, JWT auth, bcrypt hashing, rate limits, structured errors |
| Local persistence | **Implemented for development** | JSON file store used when `MONGODB_URI` is empty |
| MongoDB persistence | **Implemented** | Activated by setting `MONGODB_URI` |
| Road reporting | **Implemented** | Categories, description, location, photo, timestamp, pending/verified/resolved states, moderator role |
| Browser GPS | **Implemented** | Explicit permission flow, watch support, denied/unavailable/error states |
| Google Maps | **Interface implemented** | Real directions, geocoding and map SDK activate when server keys are configured |
| Weather | **Interface implemented** | Live current weather and forecast activate with an OpenWeatherMap key; alerts require an alert-capable plan |
| Wheelchair resources | **Implemented** | Seven researched categories with source links; no invented specifications |
| Voice assistant | **Partially implemented locally** | Browser Web Speech API for recognition/synthesis where supported; cloud speech services not connected |
| AI road detection | **Architecture only** | Upload UI and provider contract exist; no image analysis is claimed |
| Smart wheelchair | **Architecture only** | Read-only plan; no device connected and no movement controls |
| Web push | **Architecture only** | Subscription endpoint exists; delivery needs VAPID keys and a sender |
| Android / iOS apps | **Planned** | Not built, tested, submitted or approved by any app store |

Live services are labelled as unavailable until real credentials are supplied. Demonstration notices are labelled **Demo**. The illustrative weather sample is labelled and is never presented as current.

---

## Technology decisions

### Frontend

- **React 19 + TypeScript + Vite** — fast component-based UI with type safety.
- **React Router** — real routes for every dashboard section.
- **Plain CSS design system** — avoids a heavy UI dependency and makes high-contrast, accessible styling explicit.
- **Lucide React** — consistent, lightweight icons.
- **PWA manifest + service worker** — installable app shell with a genuine offline fallback.

### Backend

- **Node.js + Express 5** — modular REST API shared by web and future mobile clients.
- **MongoDB/Mongoose** — production data store for users, reports, notifications and push subscriptions.
- **JSON repository fallback** — lets the project run locally without database credentials.
- **Zod** — request validation at every write boundary.
- **JWT + bcrypt** — stateless sessions and hashed passwords.
- **express-rate-limit + Helmet + CORS** — basic hardening.

Secrets stay on the server. The only browser-visible Maps value is a deliberately restricted **browser key**; the server Directions/Geocoding key is never sent to the client.

---

## Folder structure

```text
clearpath/
├── client/                 React + Vite PWA
│   ├── public/
│   │   ├── icons/          App icons (SVG + generated PNG)
│   │   ├── resources/      Generic wheelchair illustrations
│   │   ├── manifest.webmanifest
│   │   ├── sw.js           App-shell cache; live API is network-only
│   │   └── offline.html
│   └── src/
│       ├── components/     AppShell, MapPanel, ReportCard, UI primitives
│       ├── context/        App settings, auth session
│       ├── hooks/          Geolocation and speech hooks
│       ├── lib/            API client, formatting, geo/polyline helpers
│       ├── pages/          All dashboard sections
│       └── types.ts
├── server/
│   └── src/
│       ├── config/         Environment configuration
│       ├── lib/            Errors, geo helpers, formatting
│       ├── middleware/     Auth, validation, error handling
│       ├── modules/        auth, maps, weather, reports, resources,
│       │                   notifications, ai, config
│       └── repositories/   JSON and MongoDB adapters
├── shared/                 Constants shared by client and server
├── scripts/                Icon generator and API smoke test
├── .env.example
└── README.md
```

---

## Quick start

### Requirements

- Node.js **20.19+** (Node 22/26 recommended)
- npm 10+
- Optional: MongoDB Atlas URI or local MongoDB
- Optional: Google Maps, OpenWeatherMap and AI provider credentials

### Install and run

```bash
npm install
cp .env.example .env
npm run dev
```

- Web app: <http://localhost:5173>
- API: <http://localhost:4000/api/health>

### Production-style build

```bash
npm run build
npm start
```

The Express server serves `client/dist` when it exists, so a single process can host both API and built frontend. Use HTTPS in production: browser geolocation, service workers and push notifications require a secure origin (except localhost).

### Checks

```bash
npm run check          # TypeScript + server syntax
node scripts/smoke-test.mjs   # API smoke test while server is running
node scripts/generate-icons.mjs # Regenerate PWA PNG icons
```

---

## Environment variables

Copy `.env.example` to `.env`. All keys are optional for local development; missing integrations are reported honestly in the UI.

| Variable | Purpose | Required for |
| --- | --- | --- |
| `PORT` | API port | Default `4000` |
| `CLIENT_URL` | Allowed CORS origin | Default `http://localhost:5173` |
| `NODE_ENV` | Runtime mode | `development` / `production` |
| `JWT_SECRET` | Signs session tokens | **Set a long random value in production** |
| `JWT_EXPIRES_IN` | Token lifetime | Default `7d` |
| `MONGODB_URI` | MongoDB connection | Production persistence; omit for JSON store |
| `MODERATOR_EMAILS` | Comma-separated moderator emails | Assigns moderator role at registration |
| `GOOGLE_MAPS_API_KEY` | Server-only Directions + Geocoding | Real routes and geocoding |
| `GOOGLE_MAPS_BROWSER_KEY` | HTTP-referrer-restricted JS SDK key | Interactive map |
| `OPENWEATHERMAP_API_KEY` | Server-only weather key | Live weather and forecast |
| `OPENWEATHERMAP_ONECALL_ENABLED` | Enable alert-capable One Call adapter | Severe-weather alerts |
| `AI_PROVIDER` / `AI_API_URL` / `AI_API_KEY` | Generic image-analysis adapter | AI analysis endpoint |
| `VOICE_PROVIDER` | Future cloud speech provider marker | Not currently used |
| `WEB_PUSH_PUBLIC_KEY` | VAPID public key | Push subscription UI |
| `UPLOAD_DIR` | Photo storage directory | Default `uploads` |
| `MAX_PHOTO_BYTES` | Upload size limit | Default 5 MB |

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Google Maps key restrictions

Create two separate keys in Google Cloud:

1. **Server key** (`GOOGLE_MAPS_API_KEY`) — restrict by IP address and enable Directions API + Geocoding API. Never add it to frontend code.
2. **Browser key** (`GOOGLE_MAPS_BROWSER_KEY`) — restrict by HTTP referrer (for example `http://localhost:5173/*` and your production domain) and enable Maps JavaScript API. This key is public by design but domain-restricted.

### Activating weather

Set `OPENWEATHERMAP_API_KEY`. Current weather and five-day forecast use the standard `data/2.5/weather` and `data/2.5/forecast` endpoints. Severe alerts appear only if your plan supports One Call alerts and `OPENWEATHERMAP_ONECALL_ENABLED=true`.

### Activating AI road detection

The backend adapter expects:

```http
POST {AI_API_URL}
Authorization: Bearer {AI_API_KEY}
Content-Type: application/json

{
  "image": "<base64>",
  "mimeType": "image/jpeg|image/png|image/webp",
  "name": "photo.jpg"
}
```

Expected response:

```json
{
  "detections": [
    { "label": "Cracked pavement", "category": "damaged_footpath", "confidence": 0.82 }
  ]
}
```

Results are advisory and always require human review. The UI remains disabled until the provider is configured and tested.

---

## API overview

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Health check |
| GET | `/api/config` | Public | Non-secret integration status and restricted browser key |
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Auth | Current user |
| PATCH | `/api/auth/preferences` | Auth | Save accessibility preferences |
| POST | `/api/maps/directions` | Public | Google walking directions with warnings |
| GET | `/api/maps/geocode` | Public | Address to coordinates |
| GET | `/api/weather` | Public | Live weather by `lat`/`lng` or explicit unavailable state |
| GET | `/api/reports` | Public | Reports with status/category/geo filters |
| GET | `/api/reports/:id` | Public | Single report |
| POST | `/api/reports` | Public, rate-limited | Create report; attaches user if token supplied |
| PATCH | `/api/reports/:id/status` | Moderator | Update report status |
| GET | `/api/resources` | Public | Wheelchair catalogue and sources |
| GET | `/api/notifications` | Public/auth | Public notices plus user notices |
| PATCH | `/api/notifications/:id/read` | Auth | Mark notice read |
| POST | `/api/notifications/subscribe` | Auth | Save web push subscription |
| GET | `/api/ai/status` | Public | AI adapter status |
| POST | `/api/ai/analyze` | Public | Analyse image only when adapter is configured |

All write endpoints validate input with Zod and return structured errors. Guest reporting is intentionally allowed with rate limiting; account-only actions remain protected.

---

## Dashboard sections

1. **Home Dashboard** — mission, quick actions, safety snapshot, integration status, latest notices.
2. **Smart Navigation** — Google walking routes, origin/destination, preferences, nearby reports, accessibility status.
3. **Live Weather** — current conditions, rain chance, wind, humidity, forecast, alerts, travel advice, labelled sample.
4. **Real-Time Location** — permission-based GPS, accuracy, watch mode, map marker, destination directions.
5. **Road Conditions and Alerts** — filterable reports, status timeline, moderator updates, report map.
6. **Report a Road Problem** — category, description, location, photo, date/time, pending state.
7. **AI Road Detection** — upload UI, provider contract, honest not-connected state.
8. **Wheelchair Resource Library** — seven researched categories with considerations and source links.
9. **Voice Assistant** — Bangla/English browser speech commands and audio safety summary.
10. **Safety Center** — verified reports, weather advisory, notices, travel checklist.
11. **Notifications** — filters, read state, labelled demo records, push subscription preparation.
12. **User Profile** — account details and saved preferences.
13. **Settings** — theme, text size, reduced motion, language, route preferences.

Additional sections: **Smart Wheelchair** architecture and **Authentication**.

---

## Accessibility design

- Semantic landmarks, skip links and visible focus outlines.
- Keyboard-operable navigation, forms, filters and status controls.
- WCAG-oriented contrast in both light and dark themes.
- Large touch-friendly buttons and form controls.
- Adjustable text size and reduced-motion setting.
- Explicit loading, empty, error, permission-denied and success states.
- Screen-reader announcements for toasts, voice commands and state panels.
- No route is described as safe without verification.

Automated accessibility testing and real-device testing with assistive technology are still recommended before production release.

---

## PWA behaviour

- `manifest.webmanifest` provides install support, icons, theme colour and shortcuts.
- The service worker caches only the app shell and static assets.
- `/api/*` and `/uploads/*` are **network-only** — live or user-generated information is never served from cache as current.
- Navigation requests fall back to the cached shell and then a genuine offline page.
- The offline page states that live maps, weather, GPS and reports cannot be shown as current.

---

## Data and verification model

- `users`: profile, hashed password, role, preferences.
- `reports`: category, description, location, photo, timestamp, reporter type, status.
- `notifications`: system/user notices, demo flag, read state.
- `subscriptions`: push subscription records.
- `roadConditions`: derived from reviewed reports; no separate unverified claims.
- `weather`: fetched live on demand; not stored as historical truth.

Status meanings:

- **Pending** — submitted, unverified.
- **Verified** — reviewed by a moderator.
- **Resolved** — condition reported as addressed.

Moderator status changes create a report-update notification. Set `MODERATOR_EMAILS` before registering the moderator account.

---

## Development phases

### Phase 1 — Core web application — complete

Responsive interface, dashboard, navigation UI, accessibility preferences, reporting UI, resource library.

### Phase 2 — Backend and live integrations — foundation complete

Backend, database abstraction, validation/auth, reporting storage, GPS, Google Maps and Weather adapters. Keys are required to activate live services.

### Phase 3 — Advanced features — interfaces and architecture

AI upload/provider contract, browser voice commands, cautious report-aware warnings, notification structure. Intelligent route recommendations remain limited to available report data.

### Phase 4 — Hardware integration — planned

Web Bluetooth/native adapters, documented device support, read-only device dashboard, tested sensor notifications. No unsafe movement controls.

### Phase 5 — Mobile applications — planned

React Native strategy described below. No store submissions are implied.

---

## Future React Native mobile strategy

The backend is already API-driven, so the same Express services, MongoDB collections, auth, validation and business rules can serve web, PWA, Android and iOS.

### Recommended approach

1. **Single API client package** shared by web and mobile, with platform-specific token storage injected.
2. **Expo + React Native** for the first build, with a development build for native modules.
3. **Shared UI primitives** for cards, status pills, preference toggles and safety language.
4. **Platform modules** under `mobile/src/platform/`:
   - `location/` — Android/iOS permission prompts and background location rules.
   - `maps/` — platform map SDK wrapper.
   - `weather/` — calls the shared API.
   - `notifications/` — FCM for Android, APNs for iOS via server-side sender.
   - `voice/` — device speech services.
   - `bluetooth/` — only documented, tested device protocols.
5. **Keep safety logic server-side** where possible so web and mobile never diverge.
6. **Never copy browser-only assumptions** — permissions, background execution, Bluetooth and speech differ across Android and iOS.
7. **Test on real devices** with screen readers, switch access, reduced motion and poor network conditions before submission.

### Planned mobile features

GPS, Google Maps walking navigation, live weather, road alerts, push notifications, voice assistance, accessibility settings and supported Bluetooth integrations.

The Android and iOS applications are **not published**. They must be built, tested, submitted and approved by Google Play and the Apple App Store before any such claim is made.

---

## Wheelchair resource sources

The library uses general guidance from:

- [WHO fact sheet: Assistive technology](https://www.who.int/news-room/fact-sheets/detail/assistive-technology)
- [WHO wheelchair provision guidelines announcement](https://www.who.int/news/item/05-06-2023-who-releases-new-wheelchair-provision-guidelines)
- [WHO & UNICEF Global Report on Assistive Technology](https://www.who.int/publications/i/item/9789240049451)

Images are generic illustrations, not product photographs. Dimensions, battery range, charger type, sensor support and Bluetooth compatibility are intentionally not invented — verify them with the exact manufacturer or supplier.

---

## Known limitations

- No Google Maps or Weather key is included; those integrations report their setup state.
- No AI model is connected; the AI feature cannot analyse images yet.
- No smart wheelchair is connected; only architecture and safety boundaries are present.
- Web push needs VAPID keys and a server-side delivery worker.
- The JSON store is suitable for local development, not concurrent production use.
- Severe-weather alerts depend on a provider plan that supports alerts.
- Google walking directions cannot guarantee stair-free or wheelchair-accessible routing.
- Voice quality varies by browser, operating system and installed speech voices.

---

## Contributing guidelines

- Keep live data and demonstration data clearly separated.
- Never replace an unavailable integration with fabricated values.
- Validate all new endpoints with Zod and handle permission/error states in the UI.
- Maintain keyboard access, contrast and screen-reader semantics.
- Update this README whenever a phase changes status.
# Accessible-journey-platform

---

## Deployment

**Render is the primary deployment target.** A single Render Web Service runs one Node process: the Express API serves the built Vite client from `client/dist` (with SPA fallback) on the same origin as the API. Node 22 is pinned in [`.nvmrc`](.nvmrc).

> This section documents how to deploy; it does **not** mean a deployment has been performed or verified here. Render generates the live URL only after the service is deployed — use that real URL and test it there. No URL is assumed or invented here.

- **Full manual steps, environment variables and troubleshooting:** [DEPLOYMENT.md](DEPLOYMENT.md)
- **Optional Render Blueprint:** [`render.yaml`](render.yaml)

### Key settings

| Field | Value |
| --- | --- |
| Build Command | `npm install && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Runtime / Plan | Node / Free or Starter |

### Required production configuration

- `NODE_ENV=production` and `TRUST_PROXY=1`.
- `JWT_SECRET` — unique random value of at least 32 characters with no placeholder words; generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- `MONGODB_URI` — required for persistence. `ALLOW_JSON_STORE=true` is allowed only as a temporary single-instance preview.
- `CLIENT_URL` — the **exact** URL Render assigns after deploy, with explicit origins only (no wildcards). Replace the placeholder in `render.yaml` after the first deploy and redeploy.
- `VITE_API_URL` — leave **empty** for this same-origin deployment; set it only for a split client/API deployment (read at build time).

Optional integrations (Google Maps, OpenWeatherMap, AI provider, web push) need real keys; missing keys are reported honestly as unavailable. Render's filesystem is ephemeral, so photos stored in `server/uploads` are temporary — persistent photo storage needs a mounted volume or object storage.

### Optional local production smoke test

Set the production variables locally first, then:

```bash
npm run build && npm start   # terminal 1 — leave running
npm run smoke                # terminal 2
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for the exact Render steps and live verification checklist.
