import type { Gender, Interest, InterestId } from '@/types';

export const INTERESTS: Interest[] = [
  { id: 'travel', label: 'Travel', emoji: '✈️' },
  { id: 'music', label: 'Music', emoji: '🎧' },
  { id: 'coffee', label: 'Coffee', emoji: '☕' },
  { id: 'gym', label: 'Gym', emoji: '🏋️' },
  { id: 'movies', label: 'Movies', emoji: '🎬' },
  { id: 'gaming', label: 'Gaming', emoji: '🎮' },
  { id: 'photography', label: 'Photography', emoji: '📷' },
  { id: 'art', label: 'Art', emoji: '🎨' },
  { id: 'food', label: 'Food', emoji: '🍜' },
  { id: 'books', label: 'Books', emoji: '📚' },
  { id: 'yoga', label: 'Yoga', emoji: '🧘' },
  { id: 'nightlife', label: 'Nightlife', emoji: '🌃' },
  { id: 'football', label: 'Football', emoji: '⚽' },
  { id: 'tech', label: 'Tech', emoji: '💻' },
  { id: 'pets', label: 'Pets', emoji: '🐾' },
  { id: 'fashion', label: 'Fashion', emoji: '👗' },
];

export const GENDERS: { id: Gender; label: string; emoji: string }[] = [
  { id: 'male', label: 'Male', emoji: '👨' },
  { id: 'female', label: 'Female', emoji: '👩' },
  { id: 'other', label: 'Other', emoji: '🌈' },
];

/** What the current user wants to see in Discover. */
export const GENDER_FILTERS: { id: Gender | 'everyone'; label: string }[] = [
  { id: 'everyone', label: 'Everyone' },
  { id: 'female', label: 'Women' },
  { id: 'male', label: 'Men' },
];

const interestMap = new Map<InterestId, Interest>(INTERESTS.map((item) => [item.id, item]));

export const getInterest = (id: InterestId): Interest =>
  interestMap.get(id) ?? { id, label: id, emoji: '✨' };

export const getInterests = (ids: InterestId[]): Interest[] => ids.map(getInterest);

/** Hidden development OTP used by the mock auth service. */
export const MOCK_OTP = '123456';

export const TAB_ITEMS = [
  { name: 'index', label: 'Discover', icon: 'sparkles-outline', activeIcon: 'sparkles' },
  { name: 'likes', label: 'Likes', icon: 'heart-outline', activeIcon: 'heart' },
  { name: 'chat', label: 'Chat', icon: 'chatbubble-ellipses-outline', activeIcon: 'chatbubble-ellipses' },
  { name: 'live', label: 'Live', icon: 'radio-outline', activeIcon: 'radio' },
  { name: 'profile', label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
] as const;
