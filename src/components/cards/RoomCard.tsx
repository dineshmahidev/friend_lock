import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/common/Avatar';
import { colors, fonts, gradients, radius, shadows, spacing } from '@/theme';
import type { LiveRoom } from '@/types';
import { formatCount } from '@/utils/format';

type RoomCardProps = {
  room: LiveRoom;
  onPress: () => void;
};

export function RoomCard({ room, onPress }: RoomCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${room.title}. ${room.listeners} listeners`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={room.isLive ? gradients.brandDeep : ['#4B4C59', '#3B3C46']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.accent}
      >
        <View style={styles.statusRow}>
          <View style={styles.livePill}>
            <View style={[styles.liveDot, !room.isLive && { backgroundColor: colors.textMuted }]} />
            <Text style={styles.liveText}>{room.isLive ? 'LIVE' : 'STARTING'}</Text>
          </View>
          <View style={styles.listenerPill}>
            <Ionicons name="headset-outline" size={12} color={colors.textOnDark} />
            <Text style={styles.listenerText}>{formatCount(room.listeners)}</Text>
          </View>
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {room.title}
        </Text>
        <Text style={styles.topic} numberOfLines={1}>
          {room.topic}
        </Text>

        <View style={styles.bottomRow}>
          <View style={styles.hosts}>
            {room.hosts.slice(0, 3).map((host, index) => (
              <View
                key={host.id}
                style={[styles.hostAvatar, { marginLeft: index === 0 ? 0 : -10 }]}
              >
                <Avatar uri={host.photo} size={28} ring ringColor={colors.backgroundSecondary} />
              </View>
            ))}
            <Text style={styles.hostNames} numberOfLines={1}>
              {room.hosts.map((host) => host.name).join(', ')}
            </Text>
          </View>
          <View style={styles.joinPill}>
            <Text style={styles.joinText}>Join</Text>
            <Ionicons name="arrow-forward" size={12} color={colors.textPrimary} />
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, ...shadows.card, backgroundColor: colors.backgroundSecondary },
  pressed: { opacity: 0.94, transform: [{ scale: 0.995 }] },
  accent: { borderRadius: radius.lg, padding: spacing.md, gap: 6 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    backgroundColor: 'rgba(20, 19, 26, 0.35)',
    paddingHorizontal: spacing.xs,
    height: 22,
    borderRadius: radius.pill,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accentCoral },
  liveText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8, color: colors.textOnDark },
  listenerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(20, 19, 26, 0.3)',
    paddingHorizontal: spacing.xs,
    height: 22,
    borderRadius: radius.pill,
  },
  listenerText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textOnDark },
  title: {
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 24,
    color: colors.textOnDark,
    marginTop: spacing.xxs,
  },
  topic: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.78)' },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  hosts: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  hostAvatar: { borderRadius: radius.pill, overflow: 'visible' },
  hostNames: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: 'rgba(255,255,255,0.82)',
    marginLeft: spacing.xs,
    flexShrink: 1,
  },
  joinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    height: 30,
    borderRadius: radius.pill,
  },
  joinText: { fontFamily: fonts.bold, fontSize: 12, color: colors.textPrimary },
});
