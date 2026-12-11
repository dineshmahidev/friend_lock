# FRIEND LOCK — Master Plan

Friendship & social discovery mobile app: React Native + Expo SDK 58 client with a
Laravel 12 JSON API in [`backend/`](backend/).

- Expo SDK: **58** (`expo ~58.1.2`, React Native 0.88, React 19.3)
- Language: **TypeScript** (strict)
- Routing: **Expo Router** (`src/app/` — file based routes)
- Backend: **Laravel 12** + Sanctum tokens + LiveKit PHP SDK (`backend/`, SQLite locally)
- Design reference: supplied mobile mockup (dark charcoal stage, white floating cards,
  vibrant portraits, pill controls, pink/violet/cyan/coral accents)

---

## 1. Status

| Area | Status |
|---|---|
| PART A — Expo app screens + design system | **Implemented** |
| Laravel API (`backend/`) — auth, profiles, discover, likes, chat, calls log, rooms, notifications, wallet, safety | **Implemented, 19 feature tests passing** |
| App ↔ API wiring (`src/services/*`) | **Implemented** — active when `EXPO_PUBLIC_API_BASE_URL` is set, mock fallback otherwise |
| PART B — Development build (dev client, notifications, location, secure storage, Play Billing) | **Installed, build not yet run on Codemagic** |
| LiveKit native client, CallKit, FCM push | **Not installed** — backend token issuer is ready; client packages need a real-device call test |
| TypeScript check (`npm run typecheck`) | Passing |
| Physical Android test | Not run here (no device attached) |

Current milestone: **API-connected dev build** — screens, design system, Laravel API and
native modules for notifications/location/secure storage/billing are in place. Build a
debug APK from Codemagic, point `.env` at the Laravel host, install it, then open
**Settings → Environment check** to confirm keys. Expo Go no longer has the required
native modules.

## 2. Feature matrix

| Feature | Expo Only | Native Required | Status |
|---|---|---|---|
| Splash screen | Yes | No | Implemented (branded in-app splash) |
| Onboarding | Yes | No | Implemented |
| Authentication UI (phone + OTP) | Yes | No | Implemented — **mock**, clearly badged |
| Profile creation / photo selection | Yes | No | Implemented (`expo-image-picker`, local URI) |
| Interest selection | Yes | No | Implemented |
| Gender choice in onboarding (Male / Female / Other) | Yes | No | Implemented |
| "Show me" gender filter in Discover | Yes | No | Implemented |
| Discover feed | Yes | No | Implemented (mock data) |
| Search & filters | Yes | No | Implemented (interest + online filters) |
| Likes / favourites | Yes | No | Implemented (local mock state) |
| Chat list | Yes | No | Implemented (mock) |
| Text chat UI | Yes | No | Implemented (mock replies, no realtime) |
| Settings / account | Yes | No | Implemented |
| Block & report UI | Yes | No | Implemented (UI + local state only) |
| Notifications UI | Yes | No | Implemented (in-app list, mock) |
| Premium membership UI | Yes | No | Implemented (mock paywall, no payments) |
| Live room discovery UI | Yes | No | Implemented (mock rooms) |
| Audio call | No | Yes | Planned — PART B |
| Video call | No | Yes | Planned — PART B |
| Incoming calls | Partial | Yes | Planned — PART B (CallKit / ConnectionService) |
| Live audio rooms (real) | No | Yes | Planned — PART B (LiveKit SFU) |
| Push notifications (real) | No | Yes* | Planned — PART B (*remote push needs a dev/standalone build) |

Every screen reads through `src/services/*`. With `EXPO_PUBLIC_API_BASE_URL` those
services call the Laravel API; without it they return `src/data/mock.ts`, so the UI can
still be reviewed offline. Calls audio and push delivery remain the two features that
need more native work (see the feature matrix).

## 3. Project structure (as built)

```text
backend/                   # Laravel 12 API (Sanctum, LiveKit SDK, seeders, tests)
  app/Http/Controllers/Api/  # auth, profile, discover, likes, chat, calls, rooms, wallet, safety
  app/Services/              # OTP/WhatsApp sender, LiveKit token issuer
  database/seeders/          # demo account + 10 people, chat, likes, calls, rooms
  routes/api.php
src/
  app/                     # Expo Router routes (file based)
    _layout.tsx            # fonts, providers, dark theme, stack
    index.tsx              # branded splash → routes by auth state
    onboarding.tsx
    premium.tsx            # modal paywall (mock)
    notifications.tsx
    (auth)/login.tsx
    (auth)/otp.tsx
    (auth)/profile-setup.tsx
    (tabs)/_layout.tsx     # full-width 5-icon tab bar (no labels)
    (tabs)/index.tsx       # Discover
    (tabs)/likes.tsx
    (tabs)/chat.tsx        # conversation list
    (tabs)/calls.tsx       # call log (mock history)
    (tabs)/live.tsx        # room discovery (kept as a hidden route, not a tab)
    (tabs)/profile.tsx
    chat/[id].tsx          # conversation
    live/[id].tsx          # room detail
    settings/index.tsx
    settings/blocked.tsx
    profile/edit.tsx
  components/
    common/                # Avatar, SearchBar, Chip, ScreenHeader, EmptyState/Loading, FormField, MockBadge
    buttons/               # PrimaryButton, IconButton
    profile/               # GenderPicker (Male / Female / Other)
    cards/                 # ProfileCard, ConversationRow, LikeCard, RoomCard
    chat/                  # MessageBubble, TypingIndicator
  features/
    auth/                  # AuthProvider (mock session)
    discover/              # useDiscoverFeed (filters + deck state)
    onboarding/            # slide content
  services/
    api/                   # mock transport (latency + typed errors)
    auth/                  # mock OTP + session
    discover/              # feed, likes, filters
    chat/                  # conversations, messages, mock replies
    live/                  # rooms
    users/                 # profile, blocked users, reports
    notifications/         # in-app notifications
  native/
    communication/         # PART B boundary: LiveKit gateway stub
    permissions/           # PART B: native permission map
    notifications/         # PART B: push channel plan
  hooks/                   # useAsync, useDebouncedValue
  theme/                   # colors, spacing, typography, radius, index
  types/                   # shared domain types
  utils/                   # formatting, image URLs
  constants/               # interest catalog, mock OTP, tab metadata
  data/                    # mock.ts (single source of fake data)
docs/
  EXPO_ONLY.md
  NATIVE_MODULES.md
  DESIGN_SYSTEM.md
  BACKEND_API.md
```

## 4. Product concept

The brief and the Play Store reference (FRND by Cold Brew Tech) share one idea: a
voice-first social playground rather than a photo feed. FRIEND LOCK mirrors that
structure inside an Expo-only build:

| FRND concept | FRIEND LOCK (this repo) |
|---|---|
| Gender + preference at signup | Gender picker (Male/Female/Other) in profile setup, "Show me" filter in Discover |
| Instant one-on-one audio/video connect | Chat + call buttons; real calls are **PART B** (LiveKit) |
| Live audio rooms | Live room discovery + join UI (mock); audio is **PART B** |
| Games / gifts / coins | Not built — out of scope for PART A |
| Language-first matching | English UI now; i18n is a later step |
| Safety: block, report, moderation | Block/report UI implemented; server-side moderation needed |

FRND's calling, gifts and games are native/server features. They are intentionally not
faked: the UI labels them and `src/native/communication` documents the boundary.

## 5. Design system

All colours, radii, spacing and type styles come from `src/theme` — screens never
hardcode hex values. See `docs/DESIGN_SYSTEM.md`.

## 6. Development order (as executed)

1. ✅ Inspect/scaffold project, install SDK-compatible packages, write documentation.
2. ✅ Theme + reusable UI components.
3. ✅ Navigation (5 tabs + stacks).
4. ✅ Onboarding + authentication UI (mock OTP).
5. ✅ Profile (view, edit, photo, interests).
6. ✅ Discover.
7. ✅ Likes.
8. ✅ Chat list + conversation.
9. ✅ Live rooms (now a hidden route).
10. ✅ Calls tab (mock call log replacing the Live tab).
11. ✅ Settings.
12. ✅ `npx tsc --noEmit`.
13. ✅ Laravel API in `backend/` — auth, profiles, discover, likes/matches, chat, call log,
    LiveKit token endpoint, live rooms, notifications, wallet, blocks/reports + tests.
14. ✅ Wired `src/services/*` and `AuthProvider` to the API with SecureStore token restore
    and mock fallback.
15. ⏳ Physical Android/dev-build test (no device attached in this environment).
16. ⏳ LiveKit native client + push credentials — after a real-device call test.

## 7. Run & verify

```bash
# 1. API
cd backend
php artisan migrate:fresh --seed
php artisan serve --host=0.0.0.0 --port=8000

# 2. App (new terminal, repo root)
#    .env → EXPO_PUBLIC_API_BASE_URL=http://<your-lan-ip>:8000/api
npm start
```

With the API running, login uses real OTP rows: in local mode `POST /auth/otp/send` returns
the code and the OTP screen shows it as a DEV CODE. **Skip for now** signs into the seeded
demo account (`9876543210`) instead of faking a local session. Remove
`EXPO_PUBLIC_API_BASE_URL` to fall back to mock data (`123456`).

Checks run for this milestone: `npx tsc --noEmit` (clean), `php artisan test` (19 passed),
`curl` smoke tests against `php artisan serve` (demo login, `/me`, discover, conversations,
send message, OTP send, wallet, 503 from the unconfigured LiveKit token endpoint).
A physical device test has **not** been run from this environment.

Demo path: Onboarding → phone `9876543210` → OTP (from the API response in local mode) →
profile setup → Discover → Likes / Chat / Calls / Profile → Settings.

## 8. Known limits / next steps

- Chat uses **5-second polling**, not websockets. Laravel Reverb + a `MessageSent`
  broadcast is the next step; the typing endpoint is ready for it.
- Calls audio needs the **LiveKit native client** (`@livekit/react-native`). The backend
token endpoint is finished and returns 503 until `LIVEKIT_*` keys are set.
- Push delivery needs FCM/APNs credentials; `/api/devices` already stores tokens.
- OTP delivery defaults to the **log driver**; set `WHATSAPP_DRIVER=meta` plus a verified
  WhatsApp Business number and approved template for real messages.
- Wallet top-up credits coins **without Play purchase verification**; keep the button
  disabled until server-side verification exists.
- Images are remote Unsplash URLs (require network). Seeded data can be swapped for
  uploaded photos later.
- No analytics, no AI, no paid services enabled in the app.
- `npm audit` reports 3 moderate issues in Expo's transitive toolchain (not app code).

PART B summary (details in `docs/NATIVE_MODULES.md`): LiveKit audio/video/rooms, incoming
call UI, Android foreground service and notification channel, iOS CallKit + PushKit,
native permissions, push notifications — all behind `src/native/communication`, built
with a development build / EAS build, one Android artifact containing the modules.
