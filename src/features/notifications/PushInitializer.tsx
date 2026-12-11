import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';
import { initPushNotifications } from '@/native/notifications/push';

export function PushInitializer() {
  const { session } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!session?.userId) return;
    const cleanup = initPushNotifications((path) => router.push(path as never));
    return cleanup;
  }, [session?.userId, router]);

  return null;
}
