import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors, fonts, layout, radius, spacing } from '@/theme';

type SearchBarProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  onFilterPress?: () => void;
  filterActive?: boolean;
};

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search by name, city or vibe…',
  onFilterPress,
  filterActive = false,
}: SearchBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.field}>
        <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          returnKeyType="search"
          autoCorrect={false}
        />
      </View>
      {onFilterPress ? (
        <Pressable
          onPress={onFilterPress}
          accessibilityLabel="Open filters"
          style={({ pressed }) => [
            styles.filter,
            filterActive && styles.filterActive,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={filterActive ? colors.textOnDark : colors.textPrimary}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  field: {
    flex: 1,
    height: layout.iconButton,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  input: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  filter: {
    width: layout.iconButton,
    height: layout.iconButton,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterActive: { backgroundColor: colors.primary },
});
