import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConversationDivider, ConversationRow } from '@/components/cards/ConversationRow';
import { Chip } from '@/components/common/Chip';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { MockBadge } from '@/components/common/MockBadge';
import { SearchBar } from '@/components/common/SearchBar';
import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { isApiEnabled } from '@/services/api/client';
import { getConversations } from '@/services/chat/chatService';
import { colors, fonts, layout, radius, spacing, typography } from '@/theme';

type SortMode = 'latest' | 'unread';

const SORTS: { id: SortMode; label: string }[] = [
  { id: 'latest', label: 'Latest' },
  { id: 'unread', label: 'Unread first' },
];

export default function ChatListScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortMode>('latest');
  const debounced = useDebouncedValue(query, 200);
  const { data, loading, error, reload } = useAsync(getConversations, []);
  const conversations = data ?? [];

  // Conversations change while this tab stays mounted, so refresh when it regains focus.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const filtered = useMemo(() => {
    const needle = debounced.trim().toLowerCase();
    const matched = needle
      ? conversations.filter(
          (conversation) =>
            conversation.participant.name.toLowerCase().includes(needle) ||
            conversation.lastMessage.toLowerCase().includes(needle),
        )
      : [...conversations];

    return matched.sort((a, b) => {
      if (sort === 'unread' && a.unreadCount !== b.unreadCount) {
        return b.unreadCount - a.unreadCount;
      }
      return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
    });
  }, [conversations, debounced, sort]);

  const unreadTotal = conversations.reduce((total, item) => total + item.unreadCount, 0);
  const openConversation = useCallback((id: string) => router.push(`/chat/${id}`), [router]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>KEEP IN TOUCH</Text>
          <Text style={styles.title}>Messages</Text>
        </View>
        <View style={styles.unreadPill}>
          <Ionicons name="chatbubble-ellipses" size={13} color={colors.primary} />
          <Text style={styles.unreadText}>{unreadTotal} unread</Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search conversations…" />
      </View>

      <View style={styles.sortRow}>
        {SORTS.map((option) => (
          <Chip
            key={option.id}
            label={option.label}
            selected={sort === option.id}
            onPress={() => setSort(option.id)}
            tone="outline"
            compact
          />
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.metaRow}>
          {!isApiEnabled ? <MockBadge label="MOCK CHAT" /> : null}
          <Text style={styles.metaText}>Messages do not leave this device yet.</Text>
        </View>

        {loading ? <LoadingState label="Loading conversations…" /> : null}

        {!loading && error ? (
          <EmptyState icon="alert-circle-outline" title="Could not load chats" message={error} />
        ) : null}

        {!loading && !error && filtered.length === 0 ? (
          <EmptyState
            icon="chatbubble-ellipses-outline"
            title={query ? 'No matches' : 'No conversations yet'}
            message={
              query
                ? 'Try another name or keyword.'
                : 'Match with someone in Discover and say hi — your chats will show up here.'
            }
          />
        ) : null}

        {filtered.length > 0 ? (
          <View style={styles.list}>
            {filtered.map((conversation, index) => (
              <View key={conversation.id}>
                {index > 0 ? <ConversationDivider /> : null}
                <ConversationRow
                  conversation={conversation}
                  onPress={() => openConversation(conversation.id)}
                />
              </View>
            ))}
          </View>
        ) : null}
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
  unreadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.sm,
    height: 34,
    borderRadius: radius.pill,
  },
  unreadText: { fontFamily: fonts.bold, fontSize: 11, color: colors.textOnDark },
  searchWrap: { paddingHorizontal: layout.screenX, marginTop: spacing.md },
  sortRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: layout.screenX,
    marginTop: spacing.sm,
  },
  content: { paddingBottom: spacing.xxl },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: layout.screenX,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  metaText: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  list: { marginTop: spacing.xxs },
});
