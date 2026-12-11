import { usePathname, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';
import { isApiEnabled } from '@/services/api/client';
import { getIncomingCalls } from '@/services/calls/callService';

export function IncomingCallWatcher() {
  const { session } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const lastIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isApiEnabled || !session?.userId) return;

    let active = true;

    const tick = async () => {
      if (!active) return;
      if (pathname.startsWith('/call/')) return;
      try {
        const incoming = await getIncomingCalls();
        if (!active || incoming.length === 0) return;
        const next = incoming[0];
        if (lastIdRef.current === next.id) return;
        lastIdRef.current = next.id;
        router.push({
          pathname: '/call/[id]',
          params: {
            id: next.roomName,
            kind: next.type === 'video' ? 'video' : 'audio',
            callId: next.id,
            userId: next.caller.id,
            name: next.caller.name,
            incoming: '1',
          },
        });
      } catch {
        // ignore polling errors
      }
    };

    const timer = setInterval(() => void tick(), 4000);
    void tick();

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [session?.userId, pathname, router]);

  return null;
}
