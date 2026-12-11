import { likeSeeds, users } from '@/data/mock';
import { ApiError, apiRequest, isApiEnabled, mockRequest } from '@/services/api/client';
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
  if (isApiEnabled) {
    const response = await apiRequest<{ data: User[] }>('/discover', {
      query: {
        q: filters.query.trim(),
        gender: filters.gender,
        interests: filters.interests.join(','),
        online: filters.onlineOnly ? 1 : undefined,
      },
    });

    return response.data;
  }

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
  if (isApiEnabled) {
    return apiRequest<User>(`/users/${id}`);
  }

  return mockRequest(() => {
    const user = users.find((item) => item.id === id);
    if (!user) throw new ApiError('This profile is no longer available.', 'not_found');
    return user;
  });
}

export async function sendLike(userId: string, action: 'like' | 'pass' | 'favourite'): Promise<void> {
  if (isApiEnabled) {
    await apiRequest('/likes', { method: 'POST', body: { userId, action } });
    return;
  }

  await mockRequest(() => undefined, 200);
  if (!users.some((user) => user.id === userId)) {
    throw new ApiError('This profile is no longer available.', 'not_found');
  }
  // Actions are local UI state in mock mode: nothing is persisted.
  void action;
}

export async function getLikes(): Promise<LikeEntry[]> {
  if (isApiEnabled) {
    const [received, sent, matches] = await Promise.all([
      apiRequest<LikeEntry[]>('/likes', { query: { type: 'received' } }),
      apiRequest<LikeEntry[]>('/likes', { query: { type: 'sent' } }),
      apiRequest<LikeEntry[]>('/likes', { query: { type: 'matches' } }),
    ]);

    return [...received, ...sent, ...matches];
  }

  return mockRequest(() => likeSeeds, 300);
}
