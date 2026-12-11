import { callSeeds } from '@/data/mock';
import { apiRequest, isApiEnabled, mockRequest } from '@/services/api/client';
import type { CallDirection, CallEntry, CallType } from '@/types';

/**
 * Call log. The API stores history and LiveKit tokens; the audio itself still needs the
 * native LiveKit module (not installed yet), so dialling stays disabled in the UI.
 */

export async function getCalls(): Promise<CallEntry[]> {
  if (isApiEnabled) {
    return apiRequest<CallEntry[]>('/calls/history');
  }

  return mockRequest(
    () =>
      [...callSeeds].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    280,
  );
}

export type CallLogInput = {
  userId: string;
  type: CallType;
  direction: CallDirection;
  status?: 'ended' | 'missed' | 'rejected';
  durationSec?: number;
  roomName?: string;
};

/** Records a finished or missed call so it appears in the log on every device. */
export async function logCall(input: CallLogInput): Promise<CallEntry | null> {
  if (!isApiEnabled) return null;

  return apiRequest<CallEntry>('/calls/log', { method: 'POST', body: input });
}
