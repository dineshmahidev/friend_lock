import { notificationSeeds } from '@/data/mock';
import { apiRequest, isApiEnabled, mockRequest } from '@/services/api/client';
import type { AppNotification } from '@/types';

/**
 * In-app notification feed. The backend writes rows for likes, matches, messages and
 * missed calls. Remote push delivery (FCM/APNs) still needs device tokens + credentials;
 * `POST /api/devices` is ready for that.
 */

let notifications: AppNotification[] = [...notificationSeeds];

export async function getNotifications(): Promise<AppNotification[]> {
  if (isApiEnabled) {
    return apiRequest<AppNotification[]>('/notifications');
  }

  return mockRequest(() => notifications, 260);
}

export async function markAllRead(): Promise<void> {
  if (isApiEnabled) {
    await apiRequest('/notifications/read', { method: 'POST' });
    return;
  }

  notifications = notifications.map((item) => ({ ...item, read: true }));
  await mockRequest(() => undefined, 120);
}

export async function getUnreadCount(): Promise<number> {
  if (isApiEnabled) {
    const response = await apiRequest<{ unreadCount: number }>('/notifications/unread-count');
    return response.unreadCount;
  }

  return mockRequest(() => notifications.filter((item) => !item.read).length, 80);
}
