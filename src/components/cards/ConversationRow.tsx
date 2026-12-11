import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/common/Avatar';
import { colors, fonts, layout, spacing } from '@/theme';
import type { Conversation } from '@/types';
import { formatRelative } from '@/utils/format';

type ConversationRowProps = {
  conversation: Conversation;
  onPress: () => void;
};

/**
 * Flat list row (no card): the Messages screen separates rows with hairline dividers,
 * so the row itself only carries padding and text colours for the dark stage.
 */
export function ConversationRow({ conversation, onPress }: ConversationRowProps) {
  const { participant, unreadCount, typing } = conversation;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${participant.name}${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar
        uri={participant.photo}
        size={52}
        online={participant.online}
        label={`${participant.name} avatar`}
      />
      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text style={styles.name} numberOfLines={1}>
            {participant.name}
          </Text>
          <Text style={[styles.time, unreadCount > 0 && styles.timeUnread]}>
            {formatRelative(conversation.lastMessageAt)}
          </Text>
        </View>
        <View style={styles.bottomLine}>
          <Text style={[styles.preview, typing && styles.typing]} numberOfLines={1}>
            {typing ? 'typing…' : conversation.lastMessage}
          </Text>
          {unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/** Hairline separator that runs edge to edge between two rows. */
export function ConversationDivider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: layout.screenX,
    paddingVertical: spacing.sm,
    backgroundColor: colors.transparent,
  },
  pressed: { backgroundColor: colors.backgroundSecondary },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderDark,
    opacity: 0.7,
  },
  body: { flex: 1, gap: 3 },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.textOnDark, flex: 1 },
  time: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  timeUnread: { color: colors.primary, fontFamily: fonts.bold },
  bottomLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  preview: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  typing: { color: colors.primary, fontFamily: fonts.medium },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.textOnDark },
});
