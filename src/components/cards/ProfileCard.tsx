import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getInterest } from '@/constants/interests';
import { colors, fill, fonts, gradients, radius, shadows, spacing } from '@/theme';
import type { User } from '@/types';

type ProfileCardProps = {
  user: User;
  saved?: boolean;
  onSave?: () => void;
  onPress?: () => void;
  height?: number;
};

/**
 * The hero card from the design reference: white frame, tall portrait, name + distance
 * overlay, small interest pills and a floating like button.
 */
export function ProfileCard({ user, saved = false, onSave, onPress, height = 430 }: ProfileCardProps) {
  const shownInterests = user.interests.slice(0, 3).map(getInterest);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${user.name}, ${user.age}. ${user.bio}`}
      style={({ pressed }) => [styles.card, pressed && onPress ? styles.pressed : null]}
    >
      <View style={styles.photoWrap}>
        <Image
          source={{ uri: user.photo }}
          style={{ width: '100%', height }}
          contentFit="cover"
          transition={220}
        />
        <LinearGradient colors={gradients.cardOverlay} style={styles.scrim} pointerEvents="none" />

        <View style={styles.topRow} pointerEvents="box-none">
          {user.online ? (
            <View style={styles.onlinePill}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>Online</Text>
            </View>
          ) : (
            <View style={styles.onlinePill}>
              <Text style={styles.onlineText}>Recently active</Text>
            </View>
          )}
          {user.verified ? (
            <View style={styles.verified}>
              <Ionicons name="checkmark" size={12} color={colors.textOnDark} />
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {user.name}, {user.age}
            </Text>
          </View>

          <Text style={styles.bio} numberOfLines={2}>
            {user.bio}
          </Text>

          <View style={styles.metaRow}>
            <View style={styles.distancePill}>
              <Ionicons name="location-outline" size={12} color={colors.textOnDark} />
              <Text style={styles.distanceText}>
                {user.locationShared ? `${user.distanceKm} km away` : 'Distance hidden'}
              </Text>
            </View>
            <View style={styles.interests}>
              {shownInterests.map((interest) => (
                <View key={interest.id} style={styles.interestPill}>
                  <Text style={styles.interestText}>
                    {interest.emoji} {interest.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {onSave ? (
          <Pressable
            onPress={onSave}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Remove from favourites' : 'Save to favourites'}
            style={({ pressed }) => [styles.save, pressed && { opacity: 0.85 }]}
          >
            <Ionicons
              name={saved ? 'heart' : 'heart-outline'}
              size={21}
              color={saved ? colors.primary : colors.textPrimary}
            />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 8,
    ...shadows.card,
  },
  pressed: { opacity: 0.96 },
  photoWrap: {
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.backgroundElevated,
  },
  scrim: {
    ...fill,
    top: '38%',
  },
  topRow: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    backgroundColor: 'rgba(20, 19, 26, 0.5)',
    paddingHorizontal: spacing.xs,
    height: 24,
    borderRadius: radius.pill,
  },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  onlineText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textOnDark },
  verified: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.info,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    gap: spacing.xxs,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  name: {
    fontFamily: fonts.extrabold,
    fontSize: 26,
    letterSpacing: -0.4,
    color: colors.textOnDark,
  },
  bio: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.86)',
  },
  metaRow: {
    marginTop: spacing.xs,
    gap: spacing.xs,
    paddingRight: 56,
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xxs,
    backgroundColor: 'rgba(20, 19, 26, 0.5)',
    paddingHorizontal: spacing.xs,
    height: 24,
    borderRadius: radius.pill,
  },
  distanceText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textOnDark },
  interests: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xxs },
  interestPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: spacing.xs,
    height: 22,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  interestText: { fontFamily: fonts.medium, fontSize: 10, color: colors.textOnDark },
  save: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.soft,
  },
});
