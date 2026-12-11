import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fill, fonts, gradients, radius, shadows, spacing } from '@/theme';
import type { LikeEntry } from '@/types';
import { formatRelative } from '@/utils/format';

type LikeCardProps = {
  entry: LikeEntry;
  locked?: boolean;
  onPress: () => void;
};

/** Grid card for the Likes tab. Locked cards are the premium paywall preview. */
export function LikeCard({ entry, locked = false, onPress }: LikeCardProps) {
  const { user } = entry;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={locked ? `Unlock ${user.name}'s like` : `${user.name}, ${user.age}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Image
        source={{ uri: user.photo }}
        style={styles.image}
        contentFit="cover"
        transition={180}
        blurRadius={locked ? 18 : 0}
      />
      <LinearGradient colors={gradients.cardOverlay} style={styles.scrim} pointerEvents="none" />

      {locked ? (
        <View style={styles.lockWrap}>
          <View style={styles.lockCircle}>
            <Ionicons name="lock-closed" size={16} color={colors.textOnDark} />
          </View>
          <Text style={styles.lockText}>Friend Lock+</Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.name} numberOfLines={1}>
          {locked ? 'Hidden like' : `${user.name}, ${user.age}`}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {entry.type === 'received'
            ? `Liked you · ${formatRelative(entry.createdAt)}`
            : entry.type === 'match'
              ? 'Mutual match'
              : `You liked · ${formatRelative(entry.createdAt)}`}
        </Text>
      </View>

      {entry.isNew && !locked ? (
        <View style={styles.newBadge}>
          <Text style={styles.newText}>NEW</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    aspectRatio: 0.72,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.backgroundElevated,
    ...shadows.soft,
  },
  pressed: { opacity: 0.94 },
  image: { ...fill },
  scrim: { ...fill, top: '45%' },
  lockWrap: {
    ...fill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
  },
  lockCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(20, 19, 26, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockText: { fontFamily: fonts.bold, fontSize: 11, color: colors.textOnDark },
  footer: { position: 'absolute', left: spacing.sm, right: spacing.sm, bottom: spacing.sm, gap: 1 },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.textOnDark },
  meta: { fontFamily: fonts.medium, fontSize: 11, color: 'rgba(255,255,255,0.82)' },
  newBadge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    paddingHorizontal: spacing.xs,
    height: 20,
    borderRadius: radius.pill,
    backgroundColor: colors.accentCoral,
    justifyContent: 'center',
  },
  newText: { fontFamily: fonts.bold, fontSize: 9, color: colors.textOnDark, letterSpacing: 0.5 },
});
