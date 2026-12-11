import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors, gradients, radius, shadows } from '@/theme';

type IconButtonProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  onPress?: () => void;
  size?: number;
  variant?: 'brand' | 'surface' | 'glass' | 'ghost';
  iconSize?: number;
  iconColor?: string;
  disabled?: boolean;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  onPress,
  size = 48,
  variant = 'surface',
  iconSize,
  iconColor,
  disabled = false,
  accessibilityLabel,
  style,
}: IconButtonProps) {
  const resolvedIconColor =
    iconColor ??
    (variant === 'surface'
      ? colors.textPrimary
      : variant === 'ghost'
        ? colors.textMuted
        : colors.textOnDark);

  const circle = (
    <Ionicons name={icon} size={iconSize ?? size * 0.44} color={resolvedIconColor} />
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
        variant === 'brand' && shadows.brand,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {variant === 'brand' ? (
        <LinearGradient
          colors={gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.fill, { borderRadius: size / 2 }]}
        >
          {circle}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.fill,
            { borderRadius: size / 2 },
            variant === 'surface' && { backgroundColor: colors.surface },
            variant === 'glass' && { backgroundColor: 'rgba(20, 19, 26, 0.5)' },
            variant === 'ghost' && { backgroundColor: colors.backgroundSecondary },
          ]}
        >
          {circle}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden', borderRadius: radius.pill },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.96 }] },
  disabled: { opacity: 0.45 },
});
