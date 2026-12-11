/**
 * Client-visible configuration.
 *
 * Expo only inlines variables prefixed with `EXPO_PUBLIC_`, and they are embedded in
 * the JS bundle at build time — never put API secrets here. Server-side keys (LiveKit
 * API secret, WhatsApp/OTP provider token, Play service account) live in the backend
 * and in Codemagic's environment groups; see docs/KEYS.md.
 */

const read = (key: string): string | undefined => {
  const value = process.env[key];
  return value && value.trim().length > 0 ? value.trim() : undefined;
};

export const env = {
  apiBaseUrl: read('EXPO_PUBLIC_API_BASE_URL'),
  /** LiveKit websocket URL, e.g. wss://your-project.livekit.cloud */
  liveKitUrl: read('EXPO_PUBLIC_LIVEKIT_URL'),
  /** Backend endpoint that mints a short-lived LiveKit token for the current user. */
  liveKitTokenUrl: read('EXPO_PUBLIC_LIVEKIT_TOKEN_URL'),
  /** Set to "true" once Play Billing products exist in the console. */
  billingEnabled: read('EXPO_PUBLIC_BILLING_ENABLED') === 'true',
  /** Set to "true" once the backend can send WhatsApp OTPs. */
  whatsappOtpEnabled: read('EXPO_PUBLIC_WHATSAPP_OTP_ENABLED') === 'true',
  /** Default discovery radius in km, used by the nearby/distance filter. */
  defaultRadiusKm: Number(read('EXPO_PUBLIC_DEFAULT_RADIUS_KM') ?? '25'),
};

export type EnvEntry = {
  key: string;
  label: string;
  required: boolean;
  /** What stops working while it is missing. */
  affects: string;
  present: boolean;
};

/** Drives the in-app "Environment check" screen and makes missing keys obvious in debug builds. */
export function envChecklist(): EnvEntry[] {
  return [
    {
      key: 'EXPO_PUBLIC_API_BASE_URL',
      label: 'API base URL',
      required: true,
      affects: 'Live profiles, chat, likes, calls log',
      present: Boolean(env.apiBaseUrl),
    },
    {
      key: 'EXPO_PUBLIC_LIVEKIT_URL',
      label: 'LiveKit URL',
      required: false,
      affects: 'Audio and video calls',
      present: Boolean(env.liveKitUrl),
    },
    {
      key: 'EXPO_PUBLIC_LIVEKIT_TOKEN_URL',
      label: 'LiveKit token endpoint',
      required: false,
      affects: 'Joining call rooms',
      present: Boolean(env.liveKitTokenUrl),
    },
    {
      key: 'EXPO_PUBLIC_BILLING_ENABLED',
      label: 'Google Play Billing',
      required: false,
      affects: 'Coin / wallet top-up purchases',
      present: env.billingEnabled,
    },
    {
      key: 'EXPO_PUBLIC_WHATSAPP_OTP_ENABLED',
      label: 'WhatsApp OTP delivery',
      required: false,
      affects: 'Login codes sent over WhatsApp',
      present: env.whatsappOtpEnabled,
    },
  ];
}
