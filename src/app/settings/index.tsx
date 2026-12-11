import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { Avatar } from '@/components/common/Avatar';
import { MockBadge } from '@/components/common/MockBadge';
import { isApiEnabled } from '@/services/api/client';
import { ScreenHeader } from '@/components/common/ScreenHeader';
import { currentUser } from '@/data/mock';
import { useAuth } from '@/features/auth/AuthProvider';
import { deleteAccount, getProfile, updatePreferences } from '@/services/users/userService';
import { colors, fonts, layout, radius, shadows, spacing } from '@/theme';

type RowProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  hint?: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
};

function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ false: colors.surfaceMuted, true: colors.primary }}
      thumbColor={colors.surface}
      ios_backgroundColor={colors.surfaceMuted}
      style={styles.switch}
    />
  );
}

function SettingRow({ icon, label, hint, value, right, onPress, last }: RowProps) {
  const content = (
    <>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={17} color={colors.primaryDark} />
      </View>
      <View style={styles.rowTexts}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} /> : null)}
    </>
  );

  if (!onPress) return <View style={[styles.row, !last && styles.rowDivider]}>{content}</View>;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && styles.rowPressed]}
    >
      {content}
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { session, signOutUser } = useAuth();

  const [likes, setLikes] = useState(true);
  const [messages, setMessages] = useState(true);
  const [rooms, setRooms] = useState(false);
  const [showDistance, setShowDistance] = useState(true);
  const [showOnline, setShowOnline] = useState(true);

  const persist = (key: string, value: boolean) => {
    void updatePreferences({ [key]: value }).catch(() => undefined);
  };

  useEffect(() => {
    getProfile()
      .then((profile) => {
        const prefs = (profile as { preferences?: Record<string, boolean> }).preferences ?? {};
        if (typeof prefs.likes === 'boolean') setLikes(prefs.likes);
        if (typeof prefs.messages === 'boolean') setMessages(prefs.messages);
        if (typeof prefs.rooms === 'boolean') setRooms(prefs.rooms);
        if (typeof prefs.showDistance === 'boolean') setShowDistance(prefs.showDistance);
        if (typeof prefs.showOnline === 'boolean') setShowOnline(prefs.showOnline);
      })
      .catch(() => undefined);
  }, []);

  const confirmDelete = () =>
    Alert.alert(
      'Delete account?',
      'This removes your profile, likes and chats. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void deleteAccount().then(() => {
              void signOutUser().then(() => router.replace('/(auth)/login'));
            });
          },
        },
      ],
    );

  const phone = session?.phone ? `+91 ${session.phone}` : 'Not signed in';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Settings" subtitle="Account, privacy and support" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Avatar uri={currentUser.photo} size={54} label={currentUser.name} online />
          <View style={styles.heroTexts}>
            <Text style={styles.heroName} numberOfLines={1}>
              {currentUser.name}
            </Text>
            <Text style={styles.heroMeta} numberOfLines={1}>
              {currentUser.city}
            </Text>
            <Text style={styles.heroPhone}>{phone}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/profile/edit')}
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            style={({ pressed }) => [styles.heroAction, pressed && styles.rowPressed]}
          >
            <Ionicons name="pencil" size={16} color={colors.primaryDark} />
          </Pressable>
        </View>

        <Section title="Account">
          <SettingRow icon="call-outline" label="Mobile number" value={phone} />
          <SettingRow
            icon="person-outline"
            label="Edit profile"
            hint="Name, photo, bio, interests"
            onPress={() => router.push('/profile/edit')}
          />
          <SettingRow
            icon="sparkles-outline"
            label="Membership"
            hint="Friend Lock+ perks and plans"
            onPress={() => router.push('/premium')}
            last
          />
        </Section>

        <Section title="Notifications">
          <SettingRow
            icon="heart-outline"
            label="New likes"
            right={<Toggle label="New likes" value={likes} onChange={(v) => { setLikes(v); persist('likes', v); }} />}
          />
          <SettingRow
            icon="chatbubble-ellipses-outline"
            label="Messages"
            right={<Toggle label="Messages" value={messages} onChange={(v) => { setMessages(v); persist('messages', v); }} />}
          />
          <SettingRow
            icon="radio-outline"
            label="Live room invites"
            right={<Toggle label="Live room invites" value={rooms} onChange={(v) => { setRooms(v); persist('rooms', v); }} />}
            last
          />
        </Section>

        <Section title="Privacy">
          <SettingRow
            icon="navigate-outline"
            label="Show my distance"
            hint="People see how far away you are"
            right={
              <Toggle label="Show my distance" value={showDistance} onChange={(v) => { setShowDistance(v); persist('showDistance', v); }} />
            }
          />
          <SettingRow
            icon="radio-button-on-outline"
            label="Show online status"
            right={<Toggle label="Show online status" value={showOnline} onChange={(v) => { setShowOnline(v); persist('showOnline', v); }} />}
          />
          <SettingRow
            icon="ban-outline"
            label="Blocked users"
            onPress={() => router.push('/settings/blocked')}
            last
          />
        </Section>

        <Section title="Support">
          <SettingRow
            icon="help-circle-outline"
            label="Help & support"
            onPress={() =>
              Alert.alert('Help & support', 'support@friendlock.app\nReplies within 24 hours.')
            }
          />
          <SettingRow
            icon="document-text-outline"
            label="Terms of service"
            onPress={() => Alert.alert('Terms of service', 'Legal copy is added with the backend.')}
          />
          <SettingRow
            icon="shield-checkmark-outline"
            label="Privacy policy"
            onPress={() => Alert.alert('Privacy policy', 'Legal copy is added with the backend.')}
          />
          <SettingRow
            icon="construct-outline"
            label="Environment check"
            hint="Keys and native modules in this build"
            onPress={() => router.push('/dev-check')}
            last
          />
        </Section>

        <View style={styles.mockNote}>
          {!isApiEnabled ? <MockBadge label="MOCK SETTINGS" /> : null}
          <Text style={styles.mockText}>
            These switches only change local state. Saving them needs the Laravel endpoints in
            docs/BACKEND_API.md.
          </Text>
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            label="Log out"
            variant="light"
            icon="log-out-outline"
            onPress={() =>
              Alert.alert('Log out?', 'You will return to the login screen.', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Log out',
                  style: 'destructive',
                  onPress: () => {
                    void signOutUser().then(() => router.replace('/(auth)/login'));
                  },
                },
              ])
            }
          />
          <Pressable
            onPress={confirmDelete}
            accessibilityRole="button"
            accessibilityLabel="Delete account"
            style={({ pressed }) => [styles.danger, pressed && styles.rowPressed]}
          >
            <Ionicons name="trash-outline" size={17} color={colors.error} />
            <Text style={styles.dangerText}>Delete account</Text>
          </Pressable>
        </View>

        <Text style={styles.version}>FRIEND LOCK v1.0.0 · Expo SDK 58</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingBottom: spacing.xxl,
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xxs,
  },

  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadows.card,
  },
  heroTexts: { flex: 1, gap: 1 },
  heroName: { fontFamily: fonts.bold, fontSize: 16, color: colors.textPrimary },
  heroMeta: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  heroPhone: { fontFamily: fonts.medium, fontSize: 11.5, color: colors.textSecondary },
  heroAction: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  section: { marginTop: spacing.xl, gap: spacing.xs },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
    paddingHorizontal: spacing.xxs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
    ...shadows.soft,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 2,
    minHeight: 58,
  },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowPressed: { opacity: 0.7 },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTexts: { flex: 1, gap: 1 },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 14.5, color: colors.textPrimary },
  rowHint: { fontFamily: fonts.regular, fontSize: 11.5, color: colors.textSecondary },
  rowValue: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.textSecondary },
  switch: { transform: [{ scaleX: 0.9 }, { scaleY: 0.9 }] },

  mockNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.lg,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  mockText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
  },

  actions: { gap: spacing.xs, marginTop: spacing.lg },
  danger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: layout.control,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    backgroundColor: colors.errorSoft,
  },
  dangerText: { fontFamily: fonts.bold, fontSize: 15, color: colors.error },

  version: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    letterSpacing: 0.4,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});
