# Keys and accounts — what to get, where to paste

Two kinds of values:

- **Public (`EXPO_PUBLIC_*`)** — bundled into the app, safe to ship. Put them in `.env`
  locally and in Codemagic environment variables for builds. Never a secret.
- **Secrets** — never in the app. They live in the Laravel `.env` and, for CI, in Codemagic
  environment groups.

`.env` is git-ignored; `.env.example` is the template.

---

## 1. Backend API (required)

| Item | Where to get it | Where it goes |
|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Your Laravel host, e.g. `https://api.friendlock.app/api` | `.env` + Codemagic |

Local Laravel (`backend/`): use the PC's LAN IP, not `localhost` — a phone cannot reach
the laptop's localhost. Example `http://192.168.1.10:8000/api`. Start it with
`php artisan serve --host=0.0.0.0 --port=8000` from `backend/`.

---

## 2. LiveKit — audio / video calls (PART B)

| Item | Where to get it | Where it goes |
|---|---|---|
| `LIVEKIT_URL` | [cloud.livekit.io](https://cloud.livekit.io) → project → Settings → Keys (looks like `wss://xxxx.livekit.cloud`) | `backend/.env` **and** `EXPO_PUBLIC_LIVEKIT_URL` |
| `LIVEKIT_API_KEY` | same page → API keys | `backend/.env` only (secret-ish) |
| `LIVEKIT_API_SECRET` | same page, shown once | `backend/.env` only — **never** `EXPO_PUBLIC_` |
| Token endpoint | Already implemented in `backend/`: `POST /api/calls/token` returns `{ token, url, roomName, expiresIn }` | `EXPO_PUBLIC_LIVEKIT_TOKEN_URL` |

Flow: app asks your backend for a token → backend signs it with the API key/secret → app
joins the room with `@livekit/react-native` (see `docs/NATIVE_MODULES.md`). The app never
holds the secret. The backend endpoint is done; the native LiveKit client package is the
remaining installation step.

---

## 3. Google Play Billing — coins / wallet

| Item | Where to get it | Where it goes |
|---|---|---|
| Play Console account | [play.google.com/console](https://play.google.com/console) — one-time $25 | — |
| App listing with package `com.friendlock.app` | Play Console → Create app | — |
| In-app products (coin packs) | Play Console → Monetise → Products → In-app products. IDs like `coins_100`, `coins_250`, `coins_500`, `coins_1000` | Product IDs go in the app/backend; prices live in Play Console |
| Service account JSON | Google Cloud → IAM → Service accounts → create key, then grant Play Console → Users & permissions | Backend `.env` (e.g. `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`) |
| `EXPO_PUBLIC_BILLING_ENABLED` | set `true` once products exist | `.env` + Codemagic |

Testing needs a **signed** build uploaded to Play (internal testing track) and licence
testers added. Debug APKs cannot complete real purchases — that is why the wallet top-up
button stays disabled until this is wired.

---

## 4. WhatsApp OTP login

| Item | Where to get it | Where it goes |
|---|---|---|
| WhatsApp Cloud API app | [developers.facebook.com](https://developers.facebook.com) → Create app → WhatsApp → API setup | `backend/.env` |
| `WHATSAPP_TOKEN` | WhatsApp → API setup → temporary/permanent access token | `backend/.env` only |
| `WHATSAPP_PHONE_ID` | WhatsApp → API setup → phone number ID | `backend/.env` only |
| `WHATSAPP_TEMPLATE` | WhatsApp Manager → Message templates → OTP template name (e.g. `friend_lock_otp`) | `backend/.env` |
| `WHATSAPP_DRIVER` | `log` for local development (codes go to `storage/logs/laravel.log`) or `meta` for real delivery | `backend/.env` |
| Provider account (MSG91 / Twilio / Gupshup / Interakt) | Provider dashboard | — |
| API key / auth token | Provider dashboard → API keys | Backend `.env` (`WHATSAPP_API_KEY`) |
| WhatsApp sender / template id | Provider dashboard → approved templates | Backend `.env` (`WHATSAPP_SENDER_ID`, `WHATSAPP_OTP_TEMPLATE_ID`) |
| `EXPO_PUBLIC_WHATSAPP_OTP_ENABLED` | flip to `true` after the backend sends codes | `.env` + Codemagic |

WhatsApp business templates must be approved (a few hours to a day) before OTP delivery
works. Until then the mock code `123456` is the only path.

---

## 5. Push notifications

| Item | Where to get it | Where it goes |
|---|---|---|
| `google-services.json` (FCM) | Firebase console → project → Android app `com.friendlock.app` | `app.json` → `expo.android.googleServicesFile` (or project root, git-ignored) |
| APNs key (`.p8`) | Apple Developer → Certificates, Identifiers & Profiles → Keys | Expo/EAS credentials or backend |
| Expo push token | `expo-notifications` returns it at runtime | Backend, per user row |

Android push does not work until `google-services.json` is present — that requires a
prebuild + rebuild.

---

## 6. Maps / distance (optional)

Only needed if you show a map. `expo-location` alone is enough for radius filtering.

| Item | Where to get it | Where it goes |
|---|---|---|
| Google Maps API key | Google Cloud → APIs → Maps SDK for Android → Credentials | `app.json` → `expo.android.config.googleMaps.apiKey` |

---

## 7. Codemagic

| Item | Where to get it | Where it goes |
|---|---|---|
| Account | [codemagic.io/signup](https://codemagic.io/signup) — 500 free macOS M2 minutes / month | — |
| App | Add application → pick `dineshmahidev/friend_lock` from GitHub | — |
| Env vars | App settings → Environment variables → group `friendlock` | `EXPO_PUBLIC_*` values above |

Secrets (LiveKit secret, service accounts) stay in Laravel; Codemagic only needs the public
`EXPO_PUBLIC_*` values so the bundle is configured the same way as production.

---

## Quick checklist before the first device test

1. `.env` copied from `.env.example` with `EXPO_PUBLIC_API_BASE_URL` filled (or left blank
   for mock data).
2. Debug build installed (Codemagic `android-debug` APK).
3. **Settings → Environment check** shows the keys you expect.
4. Only then are calls / billing / WhatsApp OTP testable, each after its backend part lands.
