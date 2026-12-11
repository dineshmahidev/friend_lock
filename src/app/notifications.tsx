import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/common/Avatar';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { MockBadge } from '@/components/common/MockBadge';
import { ScreenHeader } from '@/components/common/ScreenHeader';
import { useAsync } from '@/hooks/useAsync';
import { isApiEnabled } from '@/services/api/client';
import { getNotifications, markAllRead } from '@/services/notifications/notificationService';
import { colors, fonts, layout, radius, shadows, spacing } from '@/theme';
import type { AppNotification } from '@/types';
import { formatRelative } from '@/utils/format';

const ICONS: Record<AppNotification['kind'], ComponentProps<typeof Ionicons>['name']> = {
  like: 'heart',
  match: 'sparkles',
  message: 'chatbubble-ellipses',
  call: 'call',
  room: 'radio',
  system: 'information-circle',
};

const ACCENTS: Record<AppNotification['kind'], string> = {
  like: colors.primary,
  match: colors.secondary,
  message: colors.accentCyan,
  call: colors.success,
  room: colors.accentCoral,
  system: colors.textSecondary,
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { data, loading, error, reload } = useAsync(getNotifications, []);
  const notifications = data ?? [];
  const unread = notifications.filter((item) => !item.read).length;

  const readAll = async () => {
    await markAllRead();
    reload();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : 'You are all caught up'}
        right={
          unread > 0 ? (
            <Pressable onPress={() => void readAll()} hitSlop={8}>
              <Text style={styles.markAll}>Mark all read</Text>
            </Pressable>
          ) : undefined
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.metaRow}>
          {!isApiEnabled ? <MockBadge label="MOCK" /> : null}
          <Text style={styles.metaText}>Push notifications arrive when the backend is configured.</Text>
        </View>

        {loading ? <LoadingState label="Loading notifications…" /> : null}

        {!loading && error ? (
          <EmptyState icon="alert-circle-outline" title="Could not load" message={error} />
        ) : null}

        {!loading && !error && notifications.length === 0 ? (
          <EmptyState
            icon="notifications-off-outline"
            title="Nothing yet"
            message="Likes, matches and messages will land here."
          />
        ) : null}

        {notifications.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => {
              if (item.kind === 'room') router.push('/(tabs)/live');
              else if (item.kind === 'message') router.push('/(tabs)/chat');
              else router.push('/(tabs)/likes');
            }}
            style={({ pressed }) => [
              styles.row,
              !item.read && styles.rowUnread,
              pressed && { opacity: 0.85 },
            ]}
          >
            {item.avatar ? (
              <Avatar uri={item.avatar} size={44} />
            ) : (
              <View style={[styles.iconWrap, { backgroundColor: `${ACCENTS[item.kind]}1A` }]}>
                <Ionicons name={ICONS[item.kind]} size={18} color={ACCENTS[item.kind]} />
              </View>
            )}

            <View style={styles.texts}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.body} numberOfLines={2}>
                {item.body}
              </Text>
            </View>

            <View style={styles.right}>
              <Text style={styles.time}>{formatRelative(item.createdAt)}</Text>
              {!item.read ? <View style={styles.dot} /> : null}
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: layout.screenX, paddingBottom: spacing.xxl, gap: spacing.xs },
  markAll: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.primary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs },
  metaText: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.sm,
    ...shadows.soft,
  },
  rowUnread: { borderWidth: 1, borderColor: 'rgba(232,74,174,0.35)' },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.textPrimary },
  body: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 16, color: colors.textSecondary },
  right: { alignItems: 'flex-end', gap: 5 },
  time: { fontFamily: fonts.medium, fontSize: 10, color: colors.textSecondary },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary },
});
