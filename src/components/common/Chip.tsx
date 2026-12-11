import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

type ChipProps = {
  label: string;
  emoji?: string;
  selected?: boolean;
  onPress?: () => void;
  /** `glass` sits on photography, `light` on the dark stage. */
  tone?: 'solid' | 'glass' | 'outline';
  compact?: boolean;
};

export function Chip({ label, emoji, selected = false, onPress, tone = 'solid', compact }: ChipProps) {
  const isGlass = tone === 'glass';
  const isOutline = tone === 'outline';

  const backgroundColor = selected
    ? colors.primary
    : isGlass
      ? 'rgba(20, 19, 26, 0.55)'
      : isOutline
        ? colors.transparent
        : colors.surface;

  const textColor = selected
    ? colors.textOnDark
    : isGlass
      ? colors.textOnDark
      : isOutline
        ? colors.textMuted
        : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        compact && styles.compact,
        {
          backgroundColor,
          borderColor: isOutline ? colors.borderDark : colors.transparent,
          borderWidth: isOutline ? 1 : 0,
        },
        selected && styles.selected,
        pressed && onPress ? styles.pressed : null,
      ]}
    >
      {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
      <Text style={[styles.label, compact && styles.compactLabel, { color: textColor }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs + 2,
    paddingHorizontal: spacing.md,
    height: 38,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  compact: {
    height: 26,
    paddingHorizontal: spacing.xs + 2,
  },
  selected: {
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  pressed: { opacity: 0.85 },
  emoji: { fontSize: 13 },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  compactLabel: { fontSize: 11 },
});
