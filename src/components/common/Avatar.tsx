import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

type AvatarProps = {
  uri: string;
  size?: number;
  ring?: boolean;
  ringColor?: string;
  online?: boolean;
  /** Accessible label for screen readers. */
  label?: string;
};

export function Avatar({
  uri,
  size = 48,
  ring = false,
  ringColor = colors.surface,
  online = false,
  label,
}: AvatarProps) {
  const dot = Math.max(10, size * 0.26);

  return (
    <View
      style={[
        styles.wrapper,
        { width: size, height: size, borderRadius: size / 2 },
        ring && { borderWidth: 2, borderColor: ringColor },
      ]}
    >
      <Image
        source={{ uri }}
        style={{ width: '100%', height: '100%', borderRadius: size / 2 }}
        contentFit="cover"
        transition={180}
        accessibilityLabel={label}
      />
      {online ? (
        <View
          style={[
            styles.dot,
            {
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              borderWidth: Math.max(2, dot * 0.18),
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'visible',
    backgroundColor: colors.backgroundElevated,
  },
  dot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    backgroundColor: colors.success,
    borderColor: colors.background,
  },
});
