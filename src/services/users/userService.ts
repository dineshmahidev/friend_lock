import { blockedUserSeeds, currentUser } from '@/data/mock';
import { ApiError, apiRequest, isApiEnabled, mockRequest } from '@/services/api/client';
import type { ProfileDraft, User } from '@/types';

/**
 * Profile + account service. With an API base URL these calls hit Laravel
 * (`/me`, `/blocked`, `/auth/account`); otherwise the in-memory mock stays in use.
 */

let profile: User = { ...currentUser };
let blocked: User[] = [...blockedUserSeeds];

export async function getProfile(): Promise<User> {
  if (isApiEnabled) {
    return apiRequest<User>('/me');
  }

  return mockRequest(() => profile, 260);
}

async function uploadProfilePhoto(uri: string): Promise<User> {
  const form = new FormData();
  const name = uri.split('/').pop() ?? 'avatar.jpg';
  const extension = name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const type = extension === 'png' ? 'image/png' : 'image/jpeg';

  // React Native's FormData accepts a file descriptor object.
  form.append('photo', { uri, name, type } as unknown as Blob);

  return apiRequest<User>('/me/photo', { method: 'POST', form });
}

export async function updateProfile(draft: ProfileDraft): Promise<User> {
  const age = Number(draft.age);

  if (draft.name.trim().length < 2) {
    throw new ApiError('Add a name with at least 2 characters.', 'invalid_name');
  }

  if (!Number.isFinite(age) || age < 18 || age > 99) {
    throw new ApiError('Age must be between 18 and 99.', 'invalid_age');
  }

  if (isApiEnabled) {
    const isRemotePhoto = /^https?:\/\//i.test(draft.photoUri);

    const updated = await apiRequest<User>('/me', {
      method: 'PATCH',
      body: {
        name: draft.name.trim(),
        age,
        bio: draft.bio.trim(),
        city: draft.city.trim(),
        interests: draft.interests,
        gender: draft.gender,
        ...(isRemotePhoto ? { photoUrl: draft.photoUri } : {}),
      },
    });

    if (!isRemotePhoto && draft.photoUri) {
      return uploadProfilePhoto(draft.photoUri);
    }

    return updated;
  }

  profile = {
    ...profile,
    name: draft.name.trim(),
    age,
    bio: draft.bio.trim(),
    city: draft.city.trim() || profile.city,
    photo: draft.photoUri || profile.photo,
    interests: draft.interests,
    gender: draft.gender,
  };

  return mockRequest(() => profile, 500);
}

export async function getBlockedUsers(): Promise<User[]> {
  if (isApiEnabled) {
    return apiRequest<User[]>('/blocked');
  }

  return mockRequest(() => blocked, 240);
}

export async function unblockUser(userId: string): Promise<void> {
  if (isApiEnabled) {
    await apiRequest(`/users/${userId}/block`, { method: 'DELETE' });
    return;
  }

  blocked = blocked.filter((user) => user.id !== userId);
  await mockRequest(() => undefined, 200);
}

export async function blockUser(userId: string): Promise<void> {
  if (isApiEnabled) {
    await apiRequest(`/users/${userId}/block`, { method: 'POST' });
    return;
  }

  await mockRequest(() => undefined, 200);
}

export async function deleteAccount(): Promise<void> {
  if (isApiEnabled) {
    await apiRequest('/auth/account', { method: 'DELETE' });
    return;
  }

  await mockRequest(() => undefined, 600);
}

export async function updatePreferences(preferences: Record<string, boolean>): Promise<void> {
  if (isApiEnabled) {
    await apiRequest('/me/preferences', { method: 'PATCH', body: preferences });
    return;
  }

  await mockRequest(() => undefined, 200);
}

export async function reportUser(userId: string, reason: string): Promise<void> {
  if (!reason.trim()) throw new ApiError('Choose a reason before submitting.', 'invalid_reason');

  if (isApiEnabled) {
    await apiRequest(`/users/${userId}/report`, {
      method: 'POST',
      body: { reason, details: 'Reported from the mobile app' },
    });
    return;
  }

  await mockRequest(() => undefined, 400);
}
