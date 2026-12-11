/**
 * PART B — push notifications.
 *
 * Not installed yet. Remote push needs `expo-notifications` plus FCM credentials (Android)
 * and APNs keys (iOS), which also require a development / standalone build — Expo Go
 * cannot receive the FRIEND LOCK project's remote pushes.
 *
 * Planned events: incoming call, new message, new like/match, live room invite.
 * Device tokens are registered with Laravel via `POST /api/devices`.
 */
export const pushChannels = {
  incomingCalls: {
    id: 'incoming_calls',
    name: 'Incoming calls',
    importance: 'max' as const,
    sound: 'ringtone.wav',
  },
  messages: { id: 'messages', name: 'Messages', importance: 'high' as const },
  social: { id: 'social', name: 'Likes and matches', importance: 'default' as const },
};

export const isPushAvailable = false;
