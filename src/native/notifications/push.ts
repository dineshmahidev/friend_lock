import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { apiRequest, isApiEnabled } from '@/services/api/client';

let initialized = false;

export const pushChannels = {
  incomingCalls: { id: 'incoming_calls', name: 'Incoming calls' },
  messages: { id: 'messages', name: 'Messages' },
  social: { id: 'social', name: 'Likes and matches' },
};

export async function ensurePushChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(pushChannels.incomingCalls.id, {
    name: pushChannels.incomingCalls.name,
    importance: Notifications.AndroidImportance.MAX,
    sound: 'ringtone.wav',
    vibrationPattern: [0, 500, 250, 500],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });

  await Notifications.setNotificationChannelAsync(pushChannels.messages.id, {
    name: pushChannels.messages.name,
    importance: Notifications.AndroidImportance.HIGH,
  });

  await Notifications.setNotificationChannelAsync(pushChannels.social.id, {
    name: pushChannels.social.name,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function registerPushToken(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  if (!isApiEnabled) return null;

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  const tokenResponse = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );

  const token = tokenResponse.data;
  if (!token) return null;

  await apiRequest('/devices', {
    method: 'POST',
    body: { token, platform: Platform.OS === 'ios' ? 'ios' : 'android' },
  });

  return token;
}

export function routeNotification(
  data: Record<string, unknown> | undefined,
  navigate: (path: string) => void,
): void {
  const kind = String(data?.kind ?? '');
  const notificationId = data?.notificationId;

  if (kind === 'message') navigate('/(tabs)/chat');
  else if (kind === 'call') navigate('/(tabs)/calls');
  else if (kind === 'room') navigate('/(tabs)/live');
  else if (kind === 'like' || kind === 'match') navigate('/(tabs)/likes');
  else if (notificationId) navigate('/notifications');
  else navigate('/notifications');
}

export function initPushNotifications(navigate: (path: string) => void): () => void {
  if (initialized) return () => undefined;
  initialized = true;

  void ensurePushChannels();
  void registerPushToken().catch(() => undefined);

  const received = Notifications.addNotificationReceivedListener(() => {
    // Foreground delivery: the in-app feed already polls/updates; nothing else needed.
  });

  const response = Notifications.addNotificationResponseReceivedListener((event) => {
    const data = event.notification.request.content.data as Record<string, unknown> | undefined;
    routeNotification(data, navigate);
  });

  return () => {
    received.remove();
    response.remove();
    initialized = false;
  };
}

export const isPushAvailable = true;
