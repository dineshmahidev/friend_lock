import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LikeCard } from '@/components/cards/LikeCard';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { MockBadge } from '@/components/common/MockBadge';
import { useAuth } from '@/features/auth/AuthProvider';
import { useAsync } from '@/hooks/useAsync';
import { isApiEnabled } from '@/services/api/client';
import { ensureConversation } from '@/services/chat/chatService';
import { getLikes } from '@/services/discover/discoverService';
import { colors, fonts, gradients, layout, radius, shadows, spacing, typography } from '@/theme';
import type { LikeType } from '@/types';

const { width } = Dimensions.get('window');
const GRID_ITEM = (width - layout.screenX * 2 - spacing.md) / 2;

const TABS: { id: LikeType; label: string }[] = [
  { id: 'received', label: 'Received' },
  { id: 'sent', label: 'Sent' },
  { id: 'match', label: 'Matches' },
];

export default function LikesScreen() {
  const router = useRouter();
  const { isPremium } = useAuth();
  const [tab, setTab] = useState<LikeType>('received');
  const { data, loading, error } = useAsync(getLikes, []);

  const counts = useMemo(() => {
    const likes = data ?? [];
    return {
      received: likes.filter((entry) => entry.type === 'received').length,
      sent: likes.filter((entry) => entry.type === 'sent').length,
      match: likes.filter((entry) => entry.type === 'match').length,
    };
  }, [data]);

  const visible = (data ?? []).filter((entry) => entry.type === tab);
  const lockedCount = visible.filter((entry) => entry.premiumLocked && !isPremium).length;

  const openChat = async (userId: string) => {
    try {
      const conversation = await ensureConversation(userId);
      router.push(`/chat/${conversation.id}`);
    } catch {
      // Mock service failed — no navigation, nothing to recover.
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>YOUR CIRCLE</Text>
            <Text style={styles.title}>Likes</Text>
          </View>
          <Pressable
            onPress={() => router.push('/premium')}
            style={({ pressed }) => [styles.premiumPill, pressed && { opacity: 0.85 }]}
          >
            <Ionicons name="sparkles" size={13} color={colors.textOnDark} />
            <Text style={styles.premiumText}>{isPremium ? 'Friend Lock+' : 'Go Premium'}</Text>
          </Pressable>
        </View>

        <View style={styles.segment}>
          {TABS.map((item) => {
            const active = item.id === tab;
            return (
              <Pressable
                key={item.id}
                onPress={() => setTab(item.id)}
                style={[styles.segmentItem, active && styles.segmentActive]}
              >
                <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
                  {item.label}
                </Text>
                <View style={[styles.countBadge, active && styles.countBadgeActive]}>
                  <Text style={[styles.countText, active && styles.countTextActive]}>
                    {counts[item.id]}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.metaRow}>
          {!isApiEnabled ? <MockBadge label="MOCK" /> : null}
          <Text style={styles.metaText}>
            {tab === 'received'
              ? 'People who liked you. Like back to match.'
              : tab === 'sent'
                ? 'Likes you sent. Matches appear instantly.'
                : 'You both said yes. Start the conversation.'}
          </Text>
        </View>

        {loading ? <LoadingState label="Loading likes…" /> : null}

        {!loading && error ? (
          <EmptyState icon="alert-circle-outline" title="Could not load likes" message={error} />
        ) : null}

        {!loading && !error && visible.length === 0 ? (
          <EmptyState
            icon="heart-outline"
            title="Nothing here yet"
            message={
              tab === 'received'
                ? 'Complete your interests so people can find you faster.'
                : tab === 'sent'
                  ? 'Go to Discover and connect with someone.'
                  : 'A match happens when you both like each other.'
            }
          />
        ) : null}

        {!loading && !error && visible.length > 0 ? (
          <View style={styles.grid}>
            {visible.map((entry) => {
              const locked = entry.premiumLocked && !isPremium;
              return (
                <View key={entry.id} style={styles.gridItem}>
                  <LikeCard
                    entry={entry}
                    locked={locked}
                    onPress={() =>
                      locked ? router.push('/premium') : void openChat(entry.user.id)
                    }
                  />
                </View>
              );
            })}
          </View>
        ) : null}

        {lockedCount > 0 ? (
          <LinearGradient
            colors={gradients.brandDeep}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.upsell}
          >
            <View style={styles.upsellIcon}>
              <Ionicons name="lock-closed" size={18} color={colors.textOnDark} />
            </View>
            <View style={styles.upsellBody}>
              <Text style={styles.upsellTitle}>{lockedCount} people are waiting</Text>
              <Text style={styles.upsellText}>
                See every like and match instantly with Friend Lock+.
              </Text>
            </View>
            <Pressable onPress={() => router.push('/premium')} style={styles.upsellButton}>
              <Text style={styles.upsellButtonText}>Unlock</Text>
            </Pressable>
          </LinearGradient>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: spacing.xxl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xs,
  },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 2, color: colors.textMuted },
  title: { ...typography.h1 },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.sm,
    height: 36,
    borderRadius: radius.pill,
  },
  premiumText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.textOnDark },
  segment: {
    flexDirection: 'row',
    gap: 4,
    marginHorizontal: layout.screenX,
    marginTop: spacing.lg,
    padding: 4,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: radius.md,
  },
  segmentItem: {
    flex: 1,
    height: 40,
    borderRadius: radius.sm - 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentActive: { backgroundColor: colors.surface, ...shadows.soft },
  segmentLabel: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.textMuted },
  segmentLabelActive: { color: colors.textPrimary },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeActive: { backgroundColor: 'rgba(232,74,174,0.14)' },
  countText: { fontFamily: fonts.bold, fontSize: 10, color: colors.textMuted },
  countTextActive: { color: colors.primary },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: layout.screenX,
    marginTop: spacing.md,
  },
  metaText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 16,
    color: colors.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: layout.screenX,
    marginTop: spacing.sm,
  },
  gridItem: { width: GRID_ITEM },
  upsell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: layout.screenX,
    marginTop: spacing.lg,
    padding: spacing.sm,
    borderRadius: radius.lg,
    ...shadows.brand,
  },
  upsellIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upsellBody: { flex: 1, gap: 1 },
  upsellTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.textOnDark },
  upsellText: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 15, color: 'rgba(255,255,255,0.82)' },
  upsellButton: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    height: 32,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  upsellButtonText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.textPrimary },
});
