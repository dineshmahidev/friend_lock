import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/common/Avatar';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { ScreenHeader } from '@/components/common/ScreenHeader';
import { useAsync } from '@/hooks/useAsync';
import { getBlockedUsers, unblockUser } from '@/services/users/userService';
import { colors, fonts, layout, radius, shadows, spacing } from '@/theme';
import type { User } from '@/types';

export default function BlockedUsersScreen() {
  const { data, loading, error } = useAsync(getBlockedUsers, []);
  const [removed, setRemoved] = useState<string[]>([]);

  const blocked = (data ?? []).filter((user) => !removed.includes(user.id));

  const unblock = (user: User) => {
    Alert.alert(`Unblock ${user.name}?`, 'They can appear in Discover and message you again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unblock',
        onPress: () => {
          void unblockUser(user.id).then(() =>
            setRemoved((current) => [...current, user.id]),
          );
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Blocked users" subtitle="People who cannot see or message you" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? <LoadingState label="Loading blocked users…" /> : null}

        {!loading && error ? (
          <EmptyState icon="alert-circle-outline" title="Could not load the list" message={error} />
        ) : null}

        {!loading && !error && blocked.length === 0 ? (
          <EmptyState
            icon="shield-checkmark-outline"
            title="No blocked users"
            message="Anyone you block from a chat will appear here, and you can unblock them any time."
          />
        ) : null}

        {blocked.map((user) => (
          <View key={user.id} style={styles.row}>
            <Avatar uri={user.photo} size={48} />
            <View style={styles.texts}>
              <Text style={styles.name}>
                {user.name}, {user.age}
              </Text>
              <Text style={styles.city}>{user.city}</Text>
            </View>
            <Pressable
              onPress={() => unblock(user)}
              style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.buttonText}>Unblock</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: layout.screenX, paddingBottom: spacing.xxl, gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.sm,
    ...shadows.soft,
  },
  texts: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.textPrimary },
  city: { fontFamily: fonts.regular, fontSize: 11.5, color: colors.textSecondary },
  button: {
    height: 34,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    justifyContent: 'center',
  },
  buttonText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.textPrimary },
});
