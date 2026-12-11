import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing, typography } from '@/theme';

type EmptyStateProps = {
  icon?: ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
  tone?: 'dark' | 'light';
};

export function EmptyState({ icon = 'sparkles-outline', title, message, tone = 'dark' }: EmptyStateProps) {
  const light = tone === 'light';

  return (
    <View style={styles.container}>
      <View style={[styles.iconWrap, { backgroundColor: light ? colors.surfaceSecondary : colors.backgroundSecondary }]}>
        <Ionicons name={icon} size={26} color={colors.primary} />
      </View>
      <Text style={[typography.h3, styles.title, { color: light ? colors.textPrimary : colors.textOnDark }]}>
        {title}
      </Text>
      <Text style={[styles.message, { color: light ? colors.textSecondary : colors.textMuted }]}>
        {message}
      </Text>
    </View>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Text style={styles.dots}>•••</Text>
      </View>
      <Text style={[styles.message, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.xs,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: { textAlign: 'center', color: colors.textOnDark },
  message: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  dots: { color: colors.primary, fontFamily: fonts.bold, letterSpacing: 2 },
});
