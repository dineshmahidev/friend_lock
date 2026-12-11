# PART A — Expo-only capabilities

All data here is mock. These screens need no native SDK of their own, but the app as a
whole now links `expo-dev-client`, `expo-notifications`, `expo-location`,
`expo-secure-store` and `expo-iap`, so run it in a **development build**, not Expo Go
(see `NATIVE_MODULES.md`).

## Implemented

| Feature | Where | Notes |
|---|---|---|
| Branded splash | `src/app/index.tsx` | Animated logo, routes by session state |
| Onboarding | `src/app/onboarding.tsx` | 3 slides, paged dots; **Skip (test)** signs in the demo profile → home |
| Phone login (mock) | `src/app/(auth)/login.tsx` | No SMS is sent |
| OTP verification (mock) | `src/app/(auth)/otp.tsx` | Accepts `123456`, `MOCK` badge |
| Profile setup | `src/app/(auth)/profile-setup.tsx` | 3 steps: details, photo, interests |
| Photo selection | `src/app/profile/edit.tsx`, setup | `expo-image-picker` library access, local URI |
| Gender choice | profile setup + `profile/edit` | Male / Female / Other via `GenderPicker`, required before continuing |
| Discover feed | `src/app/(tabs)/index.tsx` | Mock profiles, like/pass/favourite, animated card swap; header shows notifications + avatar |
| Search & filter | Discover | Name/city/bio search + interest, online-only and "Show me" (Women / Men / Everyone) filters |
| Likes | `src/app/(tabs)/likes.tsx` | Received / Sent / Matches segmented lists |
| Premium paywall UI | `src/app/premium.tsx` | Plans + mock subscribe toggle, no payments |
| Chat list | `src/app/(tabs)/chat.tsx` | Third tab; unread badges, online dots, search |
| Conversation | `src/app/chat/[id].tsx` | Text send, image/voice bubbles, typing indicator, block/report |
| Calls | `src/app/(tabs)/calls.tsx` | Mock call log (incoming / outgoing / missed), no dialling |
| Live discovery | `src/app/(tabs)/live.tsx` | Mock rooms and categories; now a hidden route, not a tab |
| Room detail | `src/app/live/[id].tsx` | Participant grid + mic/hand/leave UI state |
| Environment check | `src/app/dev-check.tsx` | Settings → Environment check: shows which `EXPO_PUBLIC_*` keys and native modules this build has |
| Profile | `src/app/(tabs)/profile.tsx` | Own card, stats, interests, menu; header holds the mock wallet pill (top-up sheet, no payments) |
| Edit profile | `src/app/profile/edit.tsx` | Name, bio, city, photo, interests |
| Settings | `src/app/settings/index.tsx` | Account, notifications switches, privacy, help, logout, delete |
| Blocked users | `src/app/settings/blocked.tsx` | Local block list |
| Notifications UI | `src/app/notifications.tsx` | In-app list from mock service |

## Deliberate mock boundaries

- **Auth** — `src/services/auth/authService.ts` returns a fake session after OTP `123456`.
  Never presented as real verification: screens show a `MOCK` badge.
- **Realtime chat** — send appends to local state; a scripted reply arrives after ~1.4 s.
  `src/services/chat/chatService.ts` is the single seam for a real socket.
- **Calls / LiveKit** — `src/native/communication/livekitGateway.ts` only describes the
  contract; buttons that need native code are labelled `PART B`.
- **Images** — remote Unsplash URLs (network required).
- **Persistence** — session/onboarding state is in memory; a reload restarts onboarding.

## What Expo Go cannot do here

Real calls, incoming call UI, background audio, real push notifications and LiveKit rooms
require a development build. See `docs/NATIVE_MODULES.md`.
