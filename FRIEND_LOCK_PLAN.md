# FRIEND LOCK — Master Plan

Friendship & social discovery mobile app. **Frontend only** (React Native + Expo SDK 58).
The Laravel backend is a separate project and is **not** part of this repository.

- Expo SDK: **58** (`expo ~58.1.2`, React Native 0.88, React 19.3)
- Language: **TypeScript** (strict)
- Routing: **Expo Router** (`src/app/` — file based routes)
- Design reference: supplied mobile mockup (dark charcoal stage, white floating cards,
  vibrant portraits, pill controls, pink/violet/cyan/coral accents)

---

## 1. Status

| Area | Status |
|---|---|
| PART A — Expo-only app | **Implemented** |
| PART B — Development build (dev client, notifications, location, secure storage, Play Billing) | **Installed, build not yet run on Codemagic** |
| LiveKit audio/video, CallKit, FCM push | **Planned** — needs backend token issuer + credentials |
| TypeScript check (`npm run typecheck`) | Passing |
| Physical Android test | Not run here (no device attached) |

Current milestone: **dev-build ready** — all screens, design system, mock service layer and
mock auth are in place, and the native modules above are linked. Build a debug APK from
Codemagic, install it, then open **Settings → Environment check** to confirm keys.
Expo Go no longer has the required native modules.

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

**Nothing in PART A talks to a server.** Every score, message and room comes from
`src/data/mock.ts` behind a service interface, so swapping in the Laravel API means
editing `src/services/*` only.

## 3. Project structure (as built)

```text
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
13. ⏳ Physical Android test (run `npm start`, scan QR with Expo Go).
14. ⏳ PART B native integration — only after step 13 passes.

## 7. Run & verify

```bash
npm install          # already installed in this working copy
npm run typecheck    # tsc --noEmit  → passes
npm start            # Expo dev server, scan the QR with Expo Go (Android/iOS)
```

Checks run for this milestone: `npx tsc --noEmit` (clean), `npx expo-doctor` (20/20 checks
passed), `npx expo export --platform android` (bundle built, routes resolved).
A physical device test has **not** been run from this environment.

Demo path: Onboarding → phone `9876543210` → mock OTP `123456` → profile setup (or
"Use the demo profile" on step 1) → Discover → Likes / Chat / Calls / Profile → Settings.

## 8. Known limits / next steps

- Mock session is **in memory**: reloading the app returns to onboarding. No token storage yet.
- Mock OTP accepts `123456`; the screen shows a `MOCK` badge and the dev code hint.
- Chat has no socket layer — sending appends locally and a scripted mock reply arrives.
- Images are remote Unsplash URLs (require network). Replace with backend CDN URLs later.
- No analytics, no AI, no paid services, no payment SDK.
- `npm audit` reports 3 moderate issues in Expo's transitive toolchain (not app code).

PART B summary (details in `docs/NATIVE_MODULES.md`): LiveKit audio/video/rooms, incoming
call UI, Android foreground service and notification channel, iOS CallKit + PushKit,
native permissions, push notifications — all behind `src/native/communication`, built
with a development build / EAS build, one Android artifact containing the modules.
