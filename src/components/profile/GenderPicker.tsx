import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GENDERS } from '@/constants/interests';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Gender } from '@/types';

type GenderPickerProps = {
  label?: string;
  value: Gender | null;
  onChange: (value: Gender) => void;
};

/** Male / Female / Other selector used in profile setup and edit profile. */
export function GenderPicker({ label = 'I am', value, onChange }: GenderPickerProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.options}>
        {GENDERS.map((gender) => {
          const selected = value === gender.id;
          return (
            <Pressable
              key={gender.id}
              onPress={() => onChange(gender.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <Text style={styles.emoji}>{gender.emoji}</Text>
              <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
                {gender.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  options: { flexDirection: 'row', gap: spacing.xs },
  option: {
    flex: 1,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1.5,
    borderColor: colors.transparent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  optionSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(232,74,174,0.12)',
  },
  emoji: { fontSize: 15 },
  optionLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  optionLabelSelected: { color: colors.textOnDark },
});
