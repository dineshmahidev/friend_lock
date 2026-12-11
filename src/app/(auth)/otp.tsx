import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { ComponentRef } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { MockBadge } from '@/components/common/MockBadge';
import { useAuth } from '@/features/auth/AuthProvider';
import { MOCK_OTP } from '@/constants/interests';
import { isApiEnabled } from '@/services/api/client';
import { sendOtp } from '@/services/auth/authService';
import { colors, fonts, layout, radius, spacing, typography } from '@/theme';

const CODE_LENGTH = 6;

export default function OtpScreen() {
  const router = useRouter();
  const { phone, debugCode: initialDebugCode } = useLocalSearchParams<{
    phone?: string;
    debugCode?: string;
  }>();
  const { signIn } = useAuth();

  const [debugCode, setDebugCode] = useState(initialDebugCode ?? '');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [resending, setResending] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  useEffect(() => {
    const focus = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(focus);
  }, []);

  const submit = async (value: string) => {
    setError(null);
    setLoading(true);
    try {
      await signIn(phone ?? '', value);
      router.replace('/(auth)/profile-setup');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Verification failed.');
      setCode('');
    } finally {
      setLoading(false);
    }
  };

  const onChange = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    setError(null);
    if (digits.length === CODE_LENGTH) {
      void submit(digits);
    }
  };

  const resend = async () => {
    if (secondsLeft > 0 || resending) return;
    setResending(true);
    try {
      const challenge = await sendOtp(phone ?? '');
      if (challenge.debugCode) setDebugCode(challenge.debugCode);
      setSecondsLeft(45);
      setError(null);
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : 'Could not resend the code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <PrimaryButton
            label="Change number"
            variant="ghost"
            onPress={() => router.back()}
            style={styles.changeButton}
            icon="chevron-back"
          />
        </View>

        <View style={styles.body}>
          <View style={styles.iconWrap}>
            <Ionicons name="chatbubble-ellipses-outline" size={26} color={colors.primary} />
          </View>

          <Text style={styles.title}>Verify your number</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to{' '}
            <Text style={styles.phone}>+91 {phone ?? '—'}</Text>
          </Text>

          {!isApiEnabled ? (
            <View style={styles.mockRow}>
              <MockBadge />
              <Text style={styles.mockText}>Mock code: {MOCK_OTP}</Text>
            </View>
          ) : debugCode ? (
            <View style={styles.mockRow}>
              <MockBadge label="DEV CODE" />
              <Text style={styles.mockText}>Local test code: {debugCode}</Text>
            </View>
          ) : null}

          <Pressable onPress={() => inputRef.current?.focus()} style={styles.boxes}>
            {Array.from({ length: CODE_LENGTH }).map((_, index) => {
              const digit = code[index];
              const isActive = index === code.length;
              return (
                <View
                  key={index}
                  style={[styles.box, isActive && styles.boxActive, digit ? styles.boxFilled : null]}
                >
                  <Text style={styles.digit}>{digit ?? ''}</Text>
                </View>
              );
            })}
          </Pressable>

          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={onChange}
            keyboardType="number-pad"
            maxLength={CODE_LENGTH}
            style={styles.hiddenInput}
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            accessibilityLabel="One time code"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.resendRow}>
            {secondsLeft > 0 ? (
              <Text style={styles.resendHint}>
                Resend code in <Text style={styles.resendStrong}>0:{secondsLeft.toString().padStart(2, '0')}</Text>
              </Text>
            ) : (
              <Pressable onPress={resend} hitSlop={8}>
                <Text style={styles.resend}>{resending ? 'Sending…' : 'Resend code'}</Text>
              </Pressable>
            )}
          </View>

          <PrimaryButton
            label="Verify & continue"
            onPress={() => void submit(code)}
            loading={loading}
            disabled={code.length !== CODE_LENGTH}
            style={styles.cta}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xl + 20,
    alignItems: 'flex-start',
  },
  changeButton: { minHeight: 36 },
  body: {
    flex: 1,
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: { ...typography.h1 },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textMuted,
  },
  phone: { fontFamily: fonts.semibold, color: colors.textOnDark },
  mockRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xxs },
  mockText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  boxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  box: {
    flex: 1,
    height: 64,
    borderRadius: radius.sm,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.transparent,
  },
  boxActive: { borderColor: colors.primary },
  boxFilled: { backgroundColor: colors.backgroundElevated },
  digit: { fontFamily: fonts.bold, fontSize: 24, color: colors.textOnDark },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    height: 1,
    width: 1,
  },
  error: { fontFamily: fonts.medium, fontSize: 12, color: colors.error },
  resendRow: { alignItems: 'flex-start', marginTop: spacing.xxs },
  resendHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  resendStrong: { fontFamily: fonts.semibold, color: colors.textOnDark },
  resend: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  cta: { marginTop: 'auto', marginBottom: spacing.xxl },
});
