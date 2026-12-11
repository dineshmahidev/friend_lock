import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/common/Avatar';
import { Chip } from '@/components/common/Chip';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { MockBadge } from '@/components/common/MockBadge';
import { useAsync } from '@/hooks/useAsync';
import { isApiEnabled } from '@/services/api/client';
import { getCalls, startCall } from '@/services/calls/callService';
import { ensureConversation } from '@/services/chat/chatService';
import { colors, fonts, layout, radius, spacing, typography } from '@/theme';
import type { CallDirection, CallEntry } from '@/types';
import { formatDuration, formatRelative } from '@/utils/format';

type CallFilter = 'all' | CallDirection;

const FILTERS: { id: CallFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'incoming', label: 'Incoming' },
  { id: 'outgoing', label: 'Outgoing' },
  { id: 'missed', label: 'Missed' },
];

const DIRECTION: Record<
  CallDirection,
  { label: string; icon: 'arrow-down' | 'arrow-up' | 'close'; color: string }
> = {
  incoming: { label: 'Incoming', icon: 'arrow-down', color: colors.success },
  outgoing: { label: 'Outgoing', icon: 'arrow-up', color: colors.info },
  missed: { label: 'Missed', icon: 'close', color: colors.error },
};

export default function CallsScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<CallFilter>('all');
  const { data, loading, error } = useAsync(getCalls, []);
  const calls = data ?? [];

  const filtered = useMemo(
    () => (filter === 'all' ? calls : calls.filter((call) => call.direction === filter)),
    [calls, filter],
  );

  const startOutgoingCall = async (userId: string, userName: string, type: 'voice' | 'video' = 'voice') => {
    try {
      const result = await startCall(userId, type);
      router.push({
        pathname: '/call/[id]',
        params: {
          id: result.roomName,
          kind: type === 'video' ? 'video' : 'audio',
          callId: result.callId,
          userId,
          name: userName,
        },
      });
    } catch (callError) {
      Alert.alert('Call unavailable', callError instanceof Error ? callError.message : 'Try again.');
    }
  };

  const openChat = async (userId: string) => {
    try {
      const conversation = await ensureConversation(userId);
      router.push(`/chat/${conversation.id}`);
    } catch {
      Alert.alert('Chat unavailable', 'This person is no longer available.');
    }
  };

  const explainCall = (call: CallEntry) =>
    Alert.alert(
      call.direction === 'missed' ? `Missed call from ${call.user.name}` : `Call ${call.user.name}`,
      'Live voice and video calls need CallKit, LiveKit and a native build (PART B). ' +
        'This log is mock data.',
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Message instead', onPress: () => void openChat(call.user.id) },
      ],
    );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>CALL HISTORY</Text>
          <Text style={styles.title}>Calls</Text>
        </View>
        <Pressable
          onPress={() =>
            Alert.alert('New call', 'Pick a person from your chats to call.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open chats', onPress: () => router.push('/(tabs)/chat') },
            ])
          }
          style={({ pressed }) => [styles.newCall, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="call" size={14} color={colors.textOnDark} />
          <Text style={styles.newCallText}>New call</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        horizontal={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map((option) => (
            <Chip
              key={option.id}
              label={option.label}
              selected={filter === option.id}
              onPress={() => setFilter(option.id)}
              tone="outline"
              compact
            />
          ))}
        </ScrollView>

        <View style={styles.metaRow}>
          {!isApiEnabled ? <MockBadge label="MOCK CALLS" /> : null}
          <Text style={styles.metaText}>{filtered.length} recent</Text>
        </View>

        {loading ? <LoadingState label="Loading call log…" /> : null}

        {!loading && error ? (
          <EmptyState icon="alert-circle-outline" title="Could not load calls" message={error} />
        ) : null}

        {!loading && !error && filtered.length === 0 ? (
          <EmptyState
            icon="call-outline"
            title="No calls here"
            message="When you and a match start calling, every call shows up in this log."
          />
        ) : null}

        {filtered.length > 0 ? (
          <View>
            {filtered.map((call, index) => (
              <View key={call.id}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <CallRow
                  call={call}
                  onPress={() => void openChat(call.user.id)}
                  onCall={() => void startOutgoingCall(call.user.id, call.user.name, call.type === 'video' ? 'video' : 'voice')}
                />
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.notice}>
          <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
          <Text style={styles.noticeText}>
            Calls are listed from local mock data. Real dialling, ringing and audio arrive with
            PART B, so nothing here connects to another person.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function CallRow({
  call,
  onPress,
  onCall,
}: {
  call: CallEntry;
  onPress: () => void;
  onCall: () => void;
}) {
  const direction = DIRECTION[call.direction];
  const missed = call.direction === 'missed';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${call.user.name}, ${direction.label} ${
        call.type === 'video' ? 'video' : 'voice'
      } call, ${formatRelative(call.createdAt)} ago`}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
    >
      <Avatar uri={call.user.photo} size={46} online={call.user.online} label={call.user.name} />

      <View style={styles.rowText}>
        <Text style={[styles.name, missed && { color: colors.error }]} numberOfLines={1}>
          {call.user.name}
        </Text>
        <View style={styles.subRow}>
          <Ionicons name={direction.icon} size={13} color={direction.color} />
          <Text style={styles.sub} numberOfLines={1}>
            {direction.label}
            {missed ? '' : ` · ${formatDuration(call.durationSec)}`}
          </Text>
          <View style={styles.typeBadge}>
            <Ionicons
              name={call.type === 'video' ? 'videocam' : 'call'}
              size={10}
              color={colors.textMuted}
            />
            <Text style={styles.typeText}>{call.type === 'video' ? 'Video' : 'Voice'}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.time}>{formatRelative(call.createdAt)}</Text>

      <Pressable
        onPress={onCall}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Call ${call.user.name} back`}
        style={({ pressed }) => [styles.callButton, pressed && { opacity: 0.75 }]}
      >
        <Ionicons
          name={call.type === 'video' ? 'videocam' : 'call'}
          size={17}
          color={colors.primary}
        />
      </Pressable>
    </Pressable>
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
  newCall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.sm,
    height: 36,
    borderRadius: radius.pill,
  },
  newCallText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.textOnDark },
  content: { paddingBottom: spacing.xxl },
  filters: { paddingHorizontal: layout.screenX, gap: spacing.xs, paddingVertical: spacing.md },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: layout.screenX,
    marginBottom: spacing.xs,
  },
  metaText: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: layout.screenX,
    paddingVertical: spacing.sm,
  },
  rowText: { flex: 1, gap: 3 },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.textOnDark },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sub: { fontFamily: fonts.medium, fontSize: 11.5, color: colors.textMuted },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.backgroundSecondary,
  },
  typeText: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.textMuted },
  time: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderDark,
    marginLeft: layout.screenX + 46 + spacing.sm,
    opacity: 0.6,
  },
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
