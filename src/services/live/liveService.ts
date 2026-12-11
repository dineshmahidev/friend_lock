import { roomSeeds } from '@/data/mock';
import { ApiError, mockRequest } from '@/services/api/client';
import type { LiveRoom, LiveRoomCategory } from '@/types';

/** Mock live room catalogue. Real LiveKit rooms arrive in PART B. */

let rooms: LiveRoom[] = [...roomSeeds];

export async function getRooms(category: LiveRoomCategory = 'all'): Promise<LiveRoom[]> {
  return mockRequest(() => {
    const filtered = category === 'all' ? rooms : rooms.filter((room) => room.category === category);
    return [...filtered].sort((a, b) => Number(b.isLive) - Number(a.isLive));
  }, 320);
}

export async function getRoom(id: string): Promise<LiveRoom> {
  return mockRequest(() => {
    const room = rooms.find((item) => item.id === id);
    if (!room) throw new ApiError('This room has ended.', 'not_found');
    return room;
  }, 260);
}

/**
 * Joining is a local, mock step: it only increments the listener count so the UI has
 * something real to react to. LiveKit `connect()` lives in the PART B gateway.
 */
export async function joinRoom(id: string): Promise<LiveRoom> {
  return mockRequest(() => {
    const room = rooms.find((item) => item.id === id);
    if (!room) throw new ApiError('This room has ended.', 'not_found');
    room.listeners += 1;
    return room;
  }, 450);
}

export async function leaveRoom(id: string): Promise<void> {
  const room = rooms.find((item) => item.id === id);
  if (room && room.listeners > 0) room.listeners -= 1;
  await mockRequest(() => undefined, 150);
}
