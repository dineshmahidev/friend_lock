import { useCallback, useMemo, useState } from 'react';

import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getFeed, sendLike } from '@/services/discover/discoverService';
import type { Gender, InterestId, User } from '@/types';

/**
 * Discover state: filters, the visible stack, and optimistic like/pass/favourite state.
 * Likes are mock — `sendLike` is fire and forget.
 */
export function useDiscoverFeed() {
  const [query, setQuery] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [gender, setGender] = useState<Gender | 'everyone'>('everyone');
  const [interests, setInterests] = useState<InterestId[]>([]);
  const [passedIds, setPassedIds] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const debouncedQuery = useDebouncedValue(query);
  const filters = useMemo(
    () => ({ query: debouncedQuery, onlineOnly, interests, gender }),
    [debouncedQuery, onlineOnly, interests, gender],
  );

  const { data, loading, error, reload } = useAsync(() => getFeed(filters), [
    filters.query,
    filters.onlineOnly,
    filters.interests.join(','),
    filters.gender,
  ]);

  const stack = useMemo(
    () => (data ?? []).filter((user) => !passedIds.includes(user.id) && !likedIds.includes(user.id)),
    [data, passedIds, likedIds],
  );

  const current: User | null = stack[0] ?? null;

  const toggleInterest = useCallback((id: InterestId) => {
    setInterests((current2) =>
      current2.includes(id) ? current2.filter((item) => item !== id) : [...current2, id],
    );
  }, []);

  const clearFilters = useCallback(() => {
    setInterests([]);
    setOnlineOnly(false);
    setGender('everyone');
    setQuery('');
  }, []);

  const pass = useCallback((user: User) => {
    setPassedIds((currentIds) => [...currentIds, user.id]);
    void sendLike(user.id, 'pass');
  }, []);

  const like = useCallback((user: User) => {
    setLikedIds((currentIds) => [...currentIds, user.id]);
    void sendLike(user.id, 'like');
  }, []);

  const toggleSave = useCallback((user: User) => {
    setSavedIds((currentIds) =>
      currentIds.includes(user.id)
        ? currentIds.filter((id) => id !== user.id)
        : [...currentIds, user.id],
    );
    void sendLike(user.id, 'favourite');
  }, []);

  /** Clears the passed/liked stack so the deck can be reviewed again. */
  const startOver = useCallback(() => {
    setPassedIds([]);
    setLikedIds([]);
  }, []);

  return {
    startOver,
    query,
    setQuery,
    onlineOnly,
    setOnlineOnly,
    gender,
    setGender,
    interests,
    toggleInterest,
    clearFilters,
    stack,
    current,
    loading,
    error,
    reload,
    pass,
    like,
    savedIds,
    toggleSave,
    filtersActive: interests.length > 0 || onlineOnly || gender !== 'everyone',
  };
}
