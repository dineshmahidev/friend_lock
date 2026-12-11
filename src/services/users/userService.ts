import { blockedUserSeeds, currentUser } from '@/data/mock';
import { ApiError, mockRequest } from '@/services/api/client';
import type { ProfileDraft, User } from '@/types';

/**
 * Profile + account service. Mock only — `updateProfile` mutates an in-memory copy so
 * edits are visible until the app reloads.
 */

let profile: User = { ...currentUser };
let blocked: User[] = [...blockedUserSeeds];

export async function getProfile(): Promise<User> {
  return mockRequest(() => profile, 260);
}

export async function updateProfile(draft: ProfileDraft): Promise<User> {
  if (draft.name.trim().length < 2) {
    throw new ApiError('Add a name with at least 2 characters.', 'invalid_name');
  }
  const age = Number(draft.age);
  if (!Number.isFinite(age) || age < 18 || age > 99) {
    throw new ApiError('Age must be between 18 and 99.', 'invalid_age');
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
  return mockRequest(() => blocked, 240);
}

export async function unblockUser(userId: string): Promise<void> {
  blocked = blocked.filter((user) => user.id !== userId);
  await mockRequest(() => undefined, 200);
}

export async function deleteAccount(): Promise<void> {
  await mockRequest(() => undefined, 600);
}

export async function reportUser(userId: string, reason: string): Promise<void> {
  if (!reason.trim()) throw new ApiError('Choose a reason before submitting.', 'invalid_reason');
  await mockRequest(() => undefined, 400);
  void userId;
}
