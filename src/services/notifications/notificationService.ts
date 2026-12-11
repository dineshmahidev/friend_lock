import { notificationSeeds } from '@/data/mock';
import { mockRequest } from '@/services/api/client';
import type { AppNotification } from '@/types';

/** In-app notification feed. Push notifications (FCM/APNs) belong to PART B. */

let notifications: AppNotification[] = [...notificationSeeds];

export async function getNotifications(): Promise<AppNotification[]> {
  return mockRequest(() => notifications, 260);
}

export async function markAllRead(): Promise<void> {
  notifications = notifications.map((item) => ({ ...item, read: true }));
  await mockRequest(() => undefined, 120);
}

export async function getUnreadCount(): Promise<number> {
  return mockRequest(() => notifications.filter((item) => !item.read).length, 80);
}
