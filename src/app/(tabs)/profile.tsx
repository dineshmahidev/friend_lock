import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { Chip } from '@/components/common/Chip';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { MockBadge } from '@/components/common/MockBadge';
import { getInterest } from '@/constants/interests';
import { useAuth } from '@/features/auth/AuthProvider';
import { useAsync } from '@/hooks/useAsync';
import { isApiEnabled } from '@/services/api/client';
import { getLikes } from '@/services/discover/discoverService';
import { getProfile } from '@/services/users/userService';
import { getWallet } from '@/services/wallet/walletService';
import { colors, fill, fonts, gradients, layout, radius, shadows, spacing, typography } from '@/theme';

const TOP_UP_AMOUNTS = [100, 250, 500, 1000] as const;

type MenuRowProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  hint?: string;
  onPress: () => void;
  destructive?: boolean;
  last?: boolean;
};

function MenuRow({ icon, label, hint, onPress, destructive, last }: MenuRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, !last && styles.menuDivider, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
    >
      <View style={[styles.menuIcon, destructive && styles.menuIconDanger]}>
        <Ionicons
          name={icon}
          size={18}
          color={destructive ? colors.error : colors.textPrimary}
        />
      </View>
      <View style={styles.menuTexts}>
        <Text style={[styles.menuLabel, destructive && { color: colors.error }]}>{label}</Text>
        {hint ? <Text style={styles.menuHint}>{hint}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const { signOutUser, isPremium } = useAuth();
  const [showWallet, setShowWallet] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState<number>(TOP_UP_AMOUNTS[2]);
  const profileState = useAsync(getProfile, []);
  const likesState = useAsync(getLikes, []);
  const walletState = useAsync(getWallet, []);
  const { reload } = profileState;
  const reloadWallet = walletState.reload;
  const balance = walletState.data?.balance ?? 0;

  useFocusEffect(
    useCallback(() => {
      reload();
      reloadWallet();
    }, [reload, reloadWallet]),
  );

  const profile = profileState.data;
  const likes = likesState.data ?? [];
  const received = likes.filter((entry) => entry.type === 'received').length;
  const matches = likes.filter((entry) => entry.type === 'match').length;

  const logout = () =>
    Alert.alert('Log out?', 'You will return to the login screen.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          void signOutUser().then(() => router.replace('/(auth)/login'));
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>YOUR SPACE</Text>
          <Text style={styles.title}>Profile</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => setShowWallet(true)}
            style={({ pressed }) => [styles.wallet, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel={`Wallet balance ${balance} rupees. Open top up`}
          >
            <Ionicons name="wallet" size={13} color={colors.primary} />
            <Text style={styles.walletText}>₹{balance}</Text>
            <Ionicons name="chevron-down" size={11} color={colors.textMuted} />
          </Pressable>
          <Pressable
            onPress={() => router.push('/settings')}
            style={styles.settingsButton}
            accessibilityLabel="Settings"
          >
            <Ionicons name="settings-outline" size={20} color={colors.textOnDark} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {profileState.loading && !profile ? <LoadingState label="Loading your profile…" /> : null}

        {!profileState.loading && profileState.error ? (
          <EmptyState icon="alert-circle-outline" title="Profile unavailable" message={profileState.error} />
        ) : null}

        {profile ? (
          <>
            <View style={styles.card}>
              <View style={styles.cover}>
                <Image source={{ uri: profile.photo }} style={styles.coverImage} contentFit="cover" />
                <LinearGradient colors={gradients.cardOverlay} style={styles.coverScrim} />

                <View style={styles.coverTop}>
                  <View style={styles.badgeRow}>
                    {profile.verified ? (
                      <View style={styles.verifiedPill}>
                        <Ionicons name="checkmark-circle" size={12} color={colors.info} />
                        <Text style={styles.verifiedText}>Verified</Text>
                      </View>
                    ) : null}
                    {isPremium ? (
                      <View style={styles.premiumPill}>
                        <Ionicons name="sparkles" size={11} color={colors.textOnDark} />
                        <Text style={styles.premiumText}>Lock+</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <View style={styles.coverFooter}>
                  <Text style={styles.name}>
                    {profile.name}, {profile.age}
                  </Text>
                  <View style={styles.locationRow}>
                    <Ionicons name="location-outline" size={12} color="rgba(255,255,255,0.85)" />
                    <Text style={styles.location}>{profile.city}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{received}</Text>
                  <Text style={styles.statLabel}>Likes</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{matches}</Text>
                  <Text style={styles.statLabel}>Matches</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{profile.interests.length}</Text>
                  <Text style={styles.statLabel}>Interests</Text>
                </View>
              </View>

              <Pressable
                onPress={() => router.push('/profile/edit')}
                style={({ pressed }) => [styles.editButton, pressed && { opacity: 0.85 }]}
              >
                <Ionicons name="create-outline" size={16} color={colors.textPrimary} />
                <Text style={styles.editText}>Edit profile</Text>
              </Pressable>
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>About</Text>
                {!isApiEnabled ? <MockBadge label="LOCAL DATA" /> : null}
              </View>
              <Text style={styles.bio}>{profile.bio}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Interests</Text>
              <View style={styles.interests}>
                {profile.interests.map((id) => {
                  const interest = getInterest(id);
                  return <Chip key={id} label={interest.label} emoji={interest.emoji} />;
                })}
              </View>
            </View>

            <View style={styles.menu}>
              <MenuRow
                icon="create-outline"
                label="Edit profile"
                hint="Photo, bio, interests"
                onPress={() => router.push('/profile/edit')}
              />
              <MenuRow
                icon="sparkles-outline"
                label="Friend Lock+"
                hint={isPremium ? 'Active' : 'See who liked you'}
                onPress={() => router.push('/premium')}
              />
              <MenuRow
                icon="notifications-outline"
                label="Notifications"
                onPress={() => router.push('/notifications')}
              />
              <MenuRow
                icon="ban-outline"
                label="Blocked users"
                onPress={() => router.push('/settings/blocked')}
              />
              <MenuRow
                icon="settings-outline"
                label="Settings"
                onPress={() => router.push('/settings')}
              />
              <MenuRow
                icon="log-out-outline"
                label="Log out"
                destructive
                last
                onPress={logout}
              />
            </View>

            <Text style={styles.version}>
              FRIEND LOCK v1.0.0 · Expo SDK 58 · {isApiEnabled ? 'connected build' : 'mock build'}
            </Text>
          </>
        ) : null}
      </ScrollView>

      <Modal
        visible={showWallet}
        transparent
        animationType="fade"
        onRequestClose={() => setShowWallet(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setShowWallet(false)}>
          <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Top up wallet</Text>
              <Pressable onPress={() => setShowWallet(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.walletHero}>
              <View style={styles.walletHeroIcon}>
                <Ionicons name="wallet" size={22} color={colors.primaryDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.walletHeroLabel}>Current balance</Text>
                <Text style={styles.walletHeroValue}>₹{balance}</Text>
              </View>
              <MockBadge label="MOCK" />
            </View>

            <Text style={styles.sheetLabel}>Add money</Text>
            <View style={styles.amountGrid}>
              {TOP_UP_AMOUNTS.map((amount) => {
                const active = amount === topUpAmount;
                return (
                  <Pressable
                    key={amount}
                    onPress={() => setTopUpAmount(amount)}
                    style={[styles.amountOption, active && styles.amountOptionActive]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.amountText, active && styles.amountTextActive]}>
                      ₹{amount}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <PrimaryButton label={`Top up ₹${topUpAmount}`} disabled onPress={() => {}} />
            <Text style={styles.walletNote}>
              {isApiEnabled
                ? 'The balance is live from the API. Top-up stays disabled until Google Play purchase verification is enabled on the backend.'
                : 'Payments are not connected yet — amounts are demo values until the backend is configured.'}
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xs,
  },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 2, color: colors.textMuted },
  title: { ...typography.h1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wallet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.borderDark,
  },
  walletText: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.textOnDark },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingBottom: spacing.xxl },
  card: {
    marginHorizontal: layout.screenX,
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 8,
    ...shadows.card,
  },
  cover: {
    height: 260,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.backgroundElevated,
  },
  coverImage: { width: '100%', height: '100%' },
  coverScrim: { ...fill, top: '45%' },
  coverTop: { position: 'absolute', top: spacing.xs, left: spacing.xs, right: spacing.xs },
  badgeRow: { flexDirection: 'row', gap: 6 },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: spacing.xs,
    height: 22,
    borderRadius: radius.pill,
  },
  verifiedText: { fontFamily: fonts.bold, fontSize: 9.5, color: colors.textPrimary },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xs,
    height: 22,
    borderRadius: radius.pill,
  },
  premiumText: { fontFamily: fonts.bold, fontSize: 9.5, color: colors.textOnDark },
  coverFooter: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md, gap: 3 },
  name: { fontFamily: fonts.extrabold, fontSize: 26, color: colors.textOnDark, letterSpacing: -0.5 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  location: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.88)' },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  stat: { flex: 1, alignItems: 'center', gap: 1 },
  statValue: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.textPrimary },
  statLabel: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.textSecondary },
  statDivider: { width: StyleSheet.hairlineWidth, height: 26, backgroundColor: colors.border },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
    marginTop: spacing.xxs,
  },
  editText: { fontFamily: fonts.bold, fontSize: 13, color: colors.textPrimary },
  section: {
    marginHorizontal: layout.screenX,
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  bio: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.textOnDark },
  interests: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  menu: {
    marginHorizontal: layout.screenX,
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
    ...shadows.soft,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 2,
  },
  menuDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconDanger: { backgroundColor: 'rgba(239,83,80,0.1)' },
  menuTexts: { flex: 1, gap: 1 },
  menuLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textPrimary },
  menuHint: { fontFamily: fonts.regular, fontSize: 11, color: colors.textSecondary },
  version: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlayStrong,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
    ...shadows.card,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surfaceMuted,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { ...typography.h2 },
  sheetLabel: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  walletHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  walletHeroIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletHeroLabel: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.textSecondary,
  },
  walletHeroValue: { ...typography.h2, fontSize: 20 },
  amountGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  amountOption: {
    flexBasis: '48%',
    flexGrow: 1,
    height: 46,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountOptionActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  amountText: { fontFamily: fonts.bold, fontSize: 15, color: colors.textSecondary },
  amountTextActive: { color: colors.primaryDark },
  walletNote: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
