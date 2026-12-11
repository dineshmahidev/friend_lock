/**
 * PART B — native permission map.
 *
 * These strings describe what each permission is for, so the config plugin work in
 * `app.json` and the runtime request flow can be added without rediscovering them.
 * Nothing is requested at runtime today.
 */
export const permissionPlan = {
  microphone: {
    android: 'RECORD_AUDIO',
    ios: 'NSMicrophoneUsageDescription',
    reason: 'Audio and video calls, voice messages and live rooms.',
  },
  camera: {
    android: 'CAMERA',
    ios: 'NSCameraUsageDescription',
    reason: 'Video calls and profile photo capture.',
  },
  notifications: {
    android: 'POST_NOTIFICATIONS',
    ios: 'UNUserNotificationCenter authorization',
    reason: 'Incoming call and message alerts.',
  },
  foregroundService: {
    android: ['FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MICROPHONE'],
    ios: 'UIBackgroundModes: audio, voip',
    reason: 'Keep a call alive while the app is backgrounded.',
  },
} as const;
