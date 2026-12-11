import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { MockBadge } from '@/components/common/MockBadge';
import { useAuth } from '@/features/auth/AuthProvider';
import { isApiEnabled } from '@/services/api/client';
import { isValidPhone, sendOtp } from '@/services/auth/authService';
import { colors, fonts, gradients, layout, radius, shadows, spacing, typography } from '@/theme';
import { portrait } from '@/utils/images';

const socialProof = [
  portrait('1524504388940-b1c1722653e1', 120, 120),
  portrait('1506794778202-cad84cf45f1d', 120, 120),
  portrait('1517841905240-472988babdf9', 120, 120),
  portrait('1534528741775-53994a69daeb', 120, 120),
];

export default function LoginScreen() {
  const router = useRouter();
  const { signInDemo } = useAuth();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    if (!isValidPhone(phone)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      const challenge = await sendOtp(phone);
      router.push({
        pathname: '/(auth)/otp',
        params: { phone, debugCode: challenge.debugCode ?? '' },
      });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not send the code.');
    } finally {
      setLoading(false);
    }
  };

  /** Test shortcut: enter the app as the seeded demo profile without an OTP. */
  const onSkip = async () => {
    setLoading(true);
    try {
      await signInDemo();
      router.replace('/(tabs)');
    } catch (skipError) {
      setError(skipError instanceof Error ? skipError.message : 'Could not open the demo account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.stage} style={StyleSheet.absoluteFill} />
      <View style={styles.glowPink} />
      <View style={styles.glowViolet} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.hero}>
            <View style={styles.brandRow}>
              <LinearGradient colors={gradients.brand} style={styles.brandMark}>
                <Ionicons name="lock-closed" size={20} color={colors.textOnDark} />
              </LinearGradient>
              <Text style={styles.brandText}>FRIEND LOCK</Text>
            </View>

            <Text style={styles.headline}>
              Find your partner{'\n'}with us
            </Text>
            <Text style={styles.subhead}>
              Join a circle of people who actually show up.
            </Text>

            <View style={styles.proofRow}>
              <View style={styles.proofAvatars}>
                {socialProof.map((uri, index) => (
                  <View key={uri} style={[styles.proofAvatar, { marginLeft: index === 0 ? 0 : -12 }]}>
                    <Image source={{ uri }} style={styles.proofImage} contentFit="cover" />
                  </View>
                ))}
              </View>
              <View>
                <Text style={styles.proofTitle}>12,400+ nearby</Text>
                <Text style={styles.proofSubtitle}>online in your city right now</Text>
              </View>
            </View>
          </View>

          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Enter your number</Text>
              {!isApiEnabled ? <MockBadge label="MOCK OTP" /> : null}
            </View>
            <Text style={styles.sheetSubtitle}>
              {isApiEnabled
                ? 'We will send a 6-digit code over WhatsApp.'
                : 'We will text a 6-digit code. No SMS is sent in mock mode — use 123456.'}
            </Text>

            <View style={[styles.inputRow, error ? styles.inputError : null]}>
              <View style={styles.prefix}>
                <Text style={styles.prefixText}>+91</Text>
              </View>
              <TextInput
                value={phone}
                onChangeText={(value) => {
                  setPhone(value.replace(/\D/g, '').slice(0, 10));
                  setError(null);
                }}
                placeholder="98765 43210"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                style={styles.input}
                maxLength={10}
                accessibilityLabel="Mobile number"
              />
              {phone.length === 10 ? (
                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              ) : null}
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <PrimaryButton label="Send code" onPress={onSubmit} loading={loading} icon="arrow-forward" />

            <Text style={styles.terms}>
              By continuing you agree to our{' '}
              <Text style={styles.link}>Terms of Service</Text> and{' '}
              <Text style={styles.link}>Privacy Policy</Text>.
            </Text>

            <Pressable
              onPress={() => void onSkip()}
              style={styles.skipButton}
              accessibilityRole="button"
              accessibilityLabel="Skip sign in and open the home feed with the demo profile"
            >
              <Text style={styles.skipText}>Skip for now</Text>
              <Ionicons name="arrow-forward" size={14} color={colors.primaryDark} />
            </Pressable>

            <Pressable
              onPress={() => router.replace('/onboarding')}
              style={styles.backLink}
              hitSlop={8}
            >
              <Text style={styles.backText}>Back to intro</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  flex: { flex: 1 },
  glowPink: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(232, 74, 174, 0.22)',
  },
  glowViolet: {
    position: 'absolute',
    top: 150,
    left: -110,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(139, 92, 246, 0.20)',
  },
  hero: {
    flex: 1,
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.lg,
    justifyContent: 'center',
    gap: spacing.sm,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.textOnDark,
  },
  headline: { ...typography.display, marginTop: spacing.md },
  subhead: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textMuted,
    maxWidth: 260,
  },
  proofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  proofAvatars: { flexDirection: 'row', alignItems: 'center' },
  proofAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.background,
    overflow: 'hidden',
  },
  proofImage: { width: '100%', height: '100%' },
  proofTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.textOnDark },
  proofSubtitle: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl + 4,
    borderTopRightRadius: radius.xl + 4,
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
    marginBottom: spacing.xs,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { ...typography.h2, letterSpacing: -0.4 },
  sheetSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    marginTop: -4,
  },
  code: { fontFamily: fonts.bold, color: colors.textPrimary },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: layout.control,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.transparent,
  },
  inputError: { borderColor: colors.error },
  prefix: {
    paddingRight: spacing.xs,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    height: 24,
    justifyContent: 'center',
  },
  prefixText: { fontFamily: fonts.bold, fontSize: 15, color: colors.textPrimary },
  input: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  error: { fontFamily: fonts.medium, fontSize: 12, color: colors.error, marginTop: -4 },
  terms: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xxs,
  },
  link: { fontFamily: fonts.semibold, color: colors.textPrimary },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
  },
  skipText: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.primaryDark },
  backLink: { alignSelf: 'center', paddingVertical: spacing.xxs },
  backText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
});
