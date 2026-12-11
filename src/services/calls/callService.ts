import { ApiError } from '@/services/api/client';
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
  status?: 'ended' | 'missed' | 'rejected' | 'ringing' | 'accepted' | 'cancelled';
  durationSec?: number;
  roomName?: string;
  callId?: string;
};

/** Starts an outgoing call: asks Laravel for a room and notifies the callee. */
export async function startCall(userId: string, type: CallType): Promise<{ callId: string; roomName: string; type: CallType }> {
  if (!isApiEnabled) {
    throw new ApiError('Calling needs the Laravel API configured.', 'no_api');
  }

  const response = await apiRequest<{
    call?: { id?: string | number };
    roomName: string;
    type?: 'voice' | 'video';
  }>('/calls/invite', {
    method: 'POST',
    body: { userId: Number(userId), type },
  });

  return {
    callId: response.call?.id ? String(response.call.id) : '',
    roomName: response.roomName,
    type: response.type === 'video' ? 'video' : type,
  };
}

export type IncomingCall = {
  id: string;
  roomName: string;
  type: CallType;
  caller: import('@/types').User;
  createdAt: string;
};

export async function getIncomingCalls(): Promise<IncomingCall[]> {
  if (!isApiEnabled) return [];
  return apiRequest<IncomingCall[]>('/calls/incoming');
}

export async function acceptIncomingCall(callId: string): Promise<{ roomName: string; token?: unknown }> {
  return apiRequest(`/calls/${callId}/accept`, { method: 'POST' });
}

export async function declineIncomingCall(callId: string): Promise<void> {
  await apiRequest(`/calls/${callId}/decline`, { method: 'POST' });
}

export async function cancelOutgoingCall(callId: string): Promise<void> {
  await apiRequest(`/calls/${callId}/cancel`, { method: 'POST' });
}

/** Records a finished or missed call so it appears in the log on every device. */
export async function logCall(input: CallLogInput): Promise<CallEntry | null> {
  if (!isApiEnabled) return null;

  return apiRequest<CallEntry>('/calls/log', {
    method: 'POST',
    body: {
      callId: input.callId,
      userId: input.userId,
      type: input.type,
      direction: input.direction,
      status: input.status,
      durationSec: input.durationSec,
      roomName: input.roomName,
    },
  });
}
