import { callSeeds } from '@/data/mock';
import { mockRequest } from '@/services/api/client';
import type { CallEntry } from '@/types';

/**
 * Mock call log. Nothing is dialled and no audio is captured — real calls need
 * CallKit / LiveKit in a native build (PART B). The UI reads this list only.
 */
export async function getCalls(): Promise<CallEntry[]> {
  return mockRequest(
    () =>
      [...callSeeds].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    280,
  );
}
