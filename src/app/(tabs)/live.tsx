import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RoomCard } from '@/components/cards/RoomCard';
import { Chip } from '@/components/common/Chip';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { MockBadge } from '@/components/common/MockBadge';
import { useAsync } from '@/hooks/useAsync';
import { isApiEnabled } from '@/services/api/client';
import { getRooms } from '@/services/live/liveService';
import { colors, fonts, layout, radius, shadows, spacing, typography } from '@/theme';
import type { LiveRoomCategory } from '@/types';

const CATEGORIES: { id: LiveRoomCategory; label: string; emoji: string }[] = [
  { id: 'all', label: 'All rooms', emoji: '✨' },
  { id: 'music', label: 'Music', emoji: '🎧' },
  { id: 'talk', label: 'Talk', emoji: '💬' },
  { id: 'games', label: 'Games', emoji: '🎮' },
  { id: 'wellness', label: 'Wellness', emoji: '🧘' },
  { id: 'late-night', label: 'Late night', emoji: '🌙' },
];

export default function LiveScreen() {
  const router = useRouter();
  const [category, setCategory] = useState<LiveRoomCategory>('all');
  const { data, loading, error } = useAsync(() => getRooms(category), [category]);
  const rooms = data ?? [];
  const liveCount = rooms.filter((room) => room.isLive).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>VOICE ROOMS</Text>
          <Text style={styles.title}>Live</Text>
        </View>
        <Pressable
          onPress={() =>
            Alert.alert(
              'Go live',
              'Hosting a room needs LiveKit audio rooms and a development build (PART B). ' +
                'Listening and room discovery are available now in mock mode.',
            )
          }
          style={({ pressed }) => [styles.goLive, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="radio-outline" size={15} color={colors.textOnDark} />
          <Text style={styles.goLiveText}>Go live</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categories}
        >
          {CATEGORIES.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              emoji={item.emoji}
              selected={category === item.id}
              onPress={() => setCategory(item.id)}
            />
          ))}
        </ScrollView>

        <View style={styles.metaRow}>
          {!isApiEnabled ? <MockBadge label="MOCK ROOMS" /> : null}
          <Text style={styles.metaText}>{liveCount} live now · audio only</Text>
        </View>

        {loading ? <LoadingState label="Tuning in…" /> : null}

        {!loading && error ? (
          <EmptyState icon="alert-circle-outline" title="Could not load rooms" message={error} />
        ) : null}

        {!loading && !error && rooms.length === 0 ? (
          <EmptyState
            icon="radio-outline"
            title="No rooms in this category"
            message="Try another category — someone usually opens a room every hour."
          />
        ) : null}

        {!loading && !error && rooms.length > 0 ? (
          <View style={styles.list}>
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} onPress={() => router.push(`/live/${room.id}`)} />
            ))}
          </View>
        ) : null}

        <View style={styles.notice}>
          <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
          <Text style={styles.noticeText}>
            Real audio rooms connect through LiveKit and require a native build (PART B). Room
            discovery, cards and the join UI are Expo-only.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xs,
  },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 2, color: colors.textMuted },
  title: { ...typography.h1 },
  goLive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.sm,
    height: 36,
    borderRadius: radius.pill,
  },
  goLiveText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.textOnDark },
  content: { paddingBottom: spacing.xxl },
  categories: { paddingHorizontal: layout.screenX, gap: spacing.xs, paddingVertical: spacing.md },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: layout.screenX,
  },
  metaText: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  list: { paddingHorizontal: layout.screenX, gap: spacing.sm, marginTop: spacing.sm },
  notice: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginHorizontal: layout.screenX,
    marginTop: spacing.lg,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.backgroundSecondary,
  },
  noticeText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
  },
});
