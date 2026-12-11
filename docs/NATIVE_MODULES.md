# Native modules — installed, planned, and why

Status: **Expo Go no longer works.** The app now needs a custom development build
(`expo-dev-client`) because notification, location, secure-storage and billing modules are
linked in. Build one with Codemagic (`android-debug` / `android-release` workflows) or with
`npx expo run:android` locally.

## Installed today

| Need (FRND parity) | Package | Config | Notes |
|---|---|---|---|
| Custom dev build | `expo-dev-client` | none | Loads the Metro bundle, shows the dev menu |
| Push (likes, messages, invites) | `expo-notifications` | plugin: icon `assets/notification-icon.png`, colour `#E84AAE`, channel `messages` | Needs FCM credentials on Android; tokens are issued by the backend |
| Distance radius / nearby people | `expo-location` | plugin: when-in-use permission strings | Approximate location only; distance math stays server-side |
| Auth token storage | `expo-secure-store` | plugin (auto-added) | Keychain / Keystore |
| Google Play Billing (coins, wallet) | `expo-iap` | autolinked | Needs Play Console products + service account; `EXPO_PUBLIC_BILLING_ENABLED` gates the UI |
| Profile photos | `expo-image-picker` | plugin (already) | — |
| Haptics, blur, gradients, images, router | `expo-haptics`, `expo-blur`, `expo-linear-gradient`, `expo-image`, `expo-router` | — | Already in PART A |

Everything above is already in `package.json`, so the next Codemagic build includes it.

## Installed now

| Need | Package | Notes |
|---|---|---|
| Audio / video calls, live rooms | `@livekit/react-native`, `@livekit/react-native-webrtc`, `livekit-client`, `@livekit/react-native-expo-plugin`, `@config-plugins/react-native-webrtc` | Wired through `src/native/communication/livekitGateway.ts`; backend mints tokens at `POST /api/calls/token` |
| Ringtone / call audio / voice notes | `expo-audio` | Recording in chat and call audio session |
| Push notifications | `expo-notifications` | Device tokens registered to `POST /api/devices`; delivery via Expo push service |

## Still pending

| Need | Package | Why it waits |
|---|---|---|
| Incoming calls on lock screen | `react-native-callkeep` + FCM/APNs VoIP | Needs signing certificates and a push server |
| Camera preview | handled by LiveKit's WebRTC view | No separate `expo-camera` needed for calls |

When you are ready to test real calls, install them in one go:

```bash
npx expo install expo-audio
npm i @livekit/react-native @livekit/react-native-webrtc livekit-client --legacy-peer-deps
npm i -D @livekit/react-native-expo-plugin --legacy-peer-deps
```

then add `"@livekit/react-native-expo-plugin"` to `app.json` → `expo.plugins` and rebuild.
The Expo plugin injects the WebRTC pod/gradle pieces and the iOS background modes.

## Keys these modules need

All of them are documented, with "where to get it" and "where to paste it", in
[`KEYS.md`](./KEYS.md). The app reads its public values through `src/config/env.ts`; open
**Profile → Settings → Environment check** in a debug build to see which are missing.

## WhatsApp / SMS OTP

There is **no client-side module** for WhatsApp OTP. The flow is:

1. App calls `POST /api/auth/otp/send` with the phone number.
2. Laravel asks a provider (MSG91, Twilio, Gupshup or Interakt) to deliver the code over
   WhatsApp, falling back to SMS.
3. App calls `POST /api/auth/otp/verify` and stores the returned token in
   `expo-secure-store`.

The app only needs `expo-linking` (already installed) for `friendlock://` deep links and the
provider credentials live on the server — see `docs/KEYS.md`.

## Build commands

```bash
# Local debug build on a connected Android device
npx expo run:android

# Codemagic: debug APK (dev client) — tag or manual start
# Codemagic: release APK — tag or manual start
```

Do not run `expo start` in Expo Go any more: native modules will be missing.
