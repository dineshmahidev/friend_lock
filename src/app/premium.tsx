import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { MockBadge } from '@/components/common/MockBadge';
import { premiumPlans } from '@/data/mock';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, fonts, gradients, layout, radius, shadows, spacing, typography } from '@/theme';

const PERKS = [
  { icon: 'eye-outline', title: 'See every like', body: 'No blurred profiles, no guessing.' },
  { icon: 'heart-outline', title: 'Unlimited favourites', body: 'Save the people you want to circle back to.' },
  { icon: 'flash-outline', title: 'Priority discovery', body: 'Show up earlier in nearby feeds.' },
  { icon: 'radio-outline', title: 'Live room perks', body: 'Early access to exclusive voice rooms.' },
] as const;

export default function PremiumScreen() {
  const router = useRouter();
  const { isPremium, setPremium } = useAuth();
  const [planId, setPlanId] = useState(premiumPlans[1].id);
  const [processing, setProcessing] = useState(false);

  const selectedPlan = premiumPlans.find((plan) => plan.id === planId) ?? premiumPlans[0];

  const subscribe = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setPremium(true);
      Alert.alert(
        'Friend Lock+ activated (mock)',
        'No payment was taken. In production this button hands off to the store or Razorpay checkout.',
        [{ text: 'Nice', onPress: () => router.back() }],
      );
    }, 700);
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#2B2B33', colors.background]} style={StyleSheet.absoluteFill} />
      <View style={styles.glow} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <MockBadge label="NO PAYMENTS YET" />
          <Pressable onPress={() => router.back()} style={styles.close} accessibilityLabel="Close">
            <Ionicons name="close" size={20} color={colors.textOnDark} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <LinearGradient
            colors={gradients.brand}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.heroIcon}>
              <Ionicons name="sparkles" size={22} color={colors.textOnDark} />
            </View>
            <Text style={styles.heroTitle}>FRIEND LOCK+</Text>
            <Text style={styles.heroSubtitle}>
              {isPremium
                ? 'You are a member. Every like is unlocked.'
                : 'Unlock everyone who liked you and skip the guesswork.'}
            </Text>
          </LinearGradient>

          <View style={styles.perks}>
            {PERKS.map((perk) => (
              <View key={perk.title} style={styles.perk}>
                <View style={styles.perkIcon}>
                  <Ionicons name={perk.icon} size={16} color={colors.primary} />
                </View>
                <View style={styles.perkTexts}>
                  <Text style={styles.perkTitle}>{perk.title}</Text>
                  <Text style={styles.perkBody}>{perk.body}</Text>
                </View>
              </View>
            ))}
          </View>

          <Text style={styles.planLabel}>Choose a plan</Text>
          <View style={styles.plans}>
            {premiumPlans.map((plan) => {
              const active = plan.id === planId;
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => setPlanId(plan.id)}
                  style={[styles.plan, active && styles.planActive]}
                >
                  {plan.highlight ? (
                    <View style={styles.planBadge}>
                      <Text style={styles.planBadgeText}>BEST VALUE</Text>
                    </View>
                  ) : null}
                  <View style={styles.planTop}>
                    <View style={[styles.radio, active && styles.radioActive]}>
                      {active ? <View style={styles.radioDot} /> : null}
                    </View>
                    <Text style={styles.planName}>{plan.name}</Text>
                    <Text style={styles.planPrice}>{plan.price}</Text>
                  </View>
                  <Text style={styles.planPeriod}>{plan.period}</Text>
                  <View style={styles.planPerks}>
                    {plan.perks.map((perk) => (
                      <View key={perk} style={styles.planPerk}>
                        <Ionicons name="checkmark" size={12} color={colors.success} />
                        <Text style={styles.planPerkText}>{perk}</Text>
                      </View>
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          {isPremium ? (
            <>
              <View style={styles.activeRow}>
                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                <Text style={styles.activeText}>Member · renews {selectedPlan.period}</Text>
              </View>
              <PrimaryButton
                label="Cancel membership (mock)"
                variant="dark"
                onPress={() => {
                  setPremium(false);
                  Alert.alert('Membership cancelled', 'This only changed local mock state.');
                }}
              />
            </>
          ) : (
            <>
              <PrimaryButton
                label={`Continue · ${selectedPlan.price}`}
                onPress={subscribe}
                loading={processing}
                icon="lock-open-outline"
              />
              <Text style={styles.legal}>
                Mock checkout. Nothing is charged and no billing SDK is installed.
              </Text>
            </>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  glow: {
    position: 'absolute',
    top: -60,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(232, 74, 174, 0.16)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xs,
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingHorizontal: layout.screenX, paddingBottom: spacing.lg },
  hero: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.sm,
    gap: spacing.xs,
    ...shadows.brand,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 24,
    letterSpacing: 1.4,
    color: colors.textOnDark,
    marginTop: spacing.xs,
  },
  heroSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: 'rgba(255,255,255,0.9)',
    maxWidth: 280,
  },
  perks: { marginTop: spacing.lg, gap: spacing.sm },
  perk: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  perkIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(232,74,174,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkTexts: { flex: 1, gap: 1 },
  perkTitle: { fontFamily: fonts.semibold, fontSize: 13.5, color: colors.textOnDark },
  perkBody: { fontFamily: fonts.regular, fontSize: 11.5, color: colors.textMuted },
  planLabel: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
  },
  plans: { gap: spacing.xs },
  plan: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.transparent,
    gap: 2,
  },
  planActive: { borderColor: colors.primary, backgroundColor: 'rgba(232,74,174,0.08)' },
  planBadge: {
    position: 'absolute',
    top: -8,
    right: spacing.md,
    backgroundColor: colors.accentCoral,
    paddingHorizontal: spacing.xs,
    height: 18,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  planBadgeText: { fontFamily: fonts.bold, fontSize: 8.5, letterSpacing: 0.8, color: colors.textOnDark },
  planTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary },
  planName: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.textOnDark },
  planPrice: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.textOnDark },
  planPeriod: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted, marginLeft: 26 },
  planPerks: { marginTop: spacing.xs, marginLeft: 26, gap: 3 },
  planPerk: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  planPerkText: { fontFamily: fonts.regular, fontSize: 11.5, color: colors.textMuted },
  footer: {
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  activeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' },
  activeText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  legal: {
    fontFamily: fonts.regular,
    fontSize: 10.5,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 15,
  },
});
