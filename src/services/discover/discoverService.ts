import { likeSeeds, users } from '@/data/mock';
import { ApiError, mockRequest } from '@/services/api/client';
import type { Gender, InterestId, LikeEntry, User } from '@/types';

export type DiscoverFilters = {
  query: string;
  interests: InterestId[];
  onlineOnly: boolean;
  gender: Gender | 'everyone';
};

const matchesQuery = (user: User, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return (
    user.name.toLowerCase().includes(needle) ||
    user.city.toLowerCase().includes(needle) ||
    user.bio.toLowerCase().includes(needle)
  );
};

export async function getFeed(filters: DiscoverFilters): Promise<User[]> {
  return mockRequest(() =>
    users.filter((user) => {
      if (!matchesQuery(user, filters.query)) return false;
      if (filters.gender !== 'everyone' && user.gender !== filters.gender) return false;
      if (filters.onlineOnly && !user.online) return false;
      if (filters.interests.length > 0) {
        const overlap = user.interests.filter((id) => filters.interests.includes(id));
        if (overlap.length === 0) return false;
      }
      return true;
    }),
  );
}

export async function getUser(id: string): Promise<User> {
  return mockRequest(() => {
    const user = users.find((item) => item.id === id);
    if (!user) throw new ApiError('This profile is no longer available.', 'not_found');
    return user;
  });
}

export async function sendLike(userId: string, action: 'like' | 'pass' | 'favourite'): Promise<void> {
  await mockRequest(() => undefined, 200);
  if (!users.some((user) => user.id === userId)) {
    throw new ApiError('This profile is no longer available.', 'not_found');
  }
  // Actions are local UI state for now: nothing is persisted server-side.
  void action;
}

export async function getLikes(): Promise<LikeEntry[]> {
  return mockRequest(() => likeSeeds, 300);
}
