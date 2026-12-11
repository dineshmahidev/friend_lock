import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

/**
 * Honest labelling for anything backed by mock data instead of a real service.
 * Screens that show fake results (OTP, chat replies, rooms) must display this.
 */
export function MockBadge({ label = 'MOCK' }: { label?: string }) {
  return (
    <View style={styles.badge}>
      <View style={styles.dot} />
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.xs,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(245, 185, 66, 0.16)',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.warning,
  },
  text: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.6,
    color: colors.warning,
  },
});
