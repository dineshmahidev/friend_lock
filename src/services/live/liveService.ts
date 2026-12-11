import { roomSeeds } from '@/data/mock';
import { ApiError, apiRequest, isApiEnabled, mockRequest } from '@/services/api/client';
import type { LiveRoom, LiveRoomCategory } from '@/types';

/**
 * Live room catalogue. Joining returns a LiveKit token when the backend is configured;
 * playing the audio still requires the native LiveKit module, so the room screen only
 * shows the join state today.
 */

let rooms: LiveRoom[] = [...roomSeeds];

export async function getRooms(category: LiveRoomCategory = 'all'): Promise<LiveRoom[]> {
  if (isApiEnabled) {
    return apiRequest<LiveRoom[]>('/live/rooms', { query: { category } });
  }

  return mockRequest(() => {
    const filtered = category === 'all' ? rooms : rooms.filter((room) => room.category === category);
    return [...filtered].sort((a, b) => Number(b.isLive) - Number(a.isLive));
  }, 320);
}

export async function getRoom(id: string): Promise<LiveRoom> {
  if (isApiEnabled) {
    return apiRequest<LiveRoom>(`/live/rooms/${id}`);
  }

  return mockRequest(() => {
    const room = rooms.find((item) => item.id === id);
    if (!room) throw new ApiError('This room has ended.', 'not_found');
    return room;
  }, 260);
}

export type RoomJoin = {
  room: LiveRoom;
  /** Present when the backend has LiveKit credentials configured. */
  livekit: { token: string; url: string; roomName: string } | null;
};

export async function joinRoom(id: string): Promise<LiveRoom> {
  if (isApiEnabled) {
    const response = await apiRequest<RoomJoin>(`/live/rooms/${id}/join`, { method: 'POST' });
    return response.room;
  }

  return mockRequest(() => {
    const room = rooms.find((item) => item.id === id);
    if (!room) throw new ApiError('This room has ended.', 'not_found');
    room.listeners += 1;
    return room;
  }, 450);
}

export async function leaveRoom(id: string): Promise<void> {
  if (isApiEnabled) {
    await apiRequest(`/live/rooms/${id}/leave`, { method: 'POST' });
    return;
  }

  const room = rooms.find((item) => item.id === id);
  if (room && room.listeners > 0) room.listeners -= 1;
  await mockRequest(() => undefined, 150);
}
