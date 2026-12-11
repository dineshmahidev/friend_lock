import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/features/auth/AuthProvider';
import { colors, fonts, gradients, radius, shadows, spacing } from '@/theme';

/**
 * Branded splash. Waits for the mock session decision, plays a short intro, then routes:
 * onboarding → login → profile setup → app.
 */
export default function SplashRoute() {
  const router = useRouter();
  const { hasOnboarded, session, restoring } = useAuth();

  const scale = useRef(new Animated.Value(0.82)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;

  const destination = !hasOnboarded
    ? '/onboarding'
    : !session
      ? '/(auth)/login'
      : !session.profileComplete
        ? '/(auth)/profile-setup'
        : '/(tabs)';

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, { toValue: 1, damping: 12, stiffness: 130, useNativeDriver: true }),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 520,
        delay: 120,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wait for a stored session check, then route once the intro has played.
  useEffect(() => {
    if (restoring) return;

    const timer = setTimeout(() => router.replace(destination), 1900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restoring]);

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.stage} style={StyleSheet.absoluteFill} />
      <View style={styles.glow} />

      <SafeAreaView style={styles.safe}>
        <Animated.View style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ scale }] }]}>
          <LinearGradient
            colors={gradients.brand}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logo}
          >
            <Ionicons name="lock-closed" size={38} color={colors.textOnDark} />
          </LinearGradient>
        </Animated.View>

        <Animated.View style={[styles.texts, { opacity: textOpacity }]}>
          <Text style={styles.wordmark} numberOfLines={1} adjustsFontSizeToFit>
            FRIEND LOCK
          </Text>
          <Text style={styles.tagline}>Find your people. Lock in the plans.</Text>
        </Animated.View>

        <Animated.View style={[styles.footer, { opacity: textOpacity }]}>
          <View style={styles.dots}>
            <View style={[styles.dot, { backgroundColor: colors.primary }]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
          <Text style={styles.footerText}>Loading your circle…</Text>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(232, 74, 174, 0.22)',
  },
  logoWrap: { marginBottom: spacing.xl },
  logo: {
    width: 96,
    height: 96,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.brand,
  },
  texts: { alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xl, width: '100%' },
  wordmark: {
    fontFamily: fonts.extrabold,
    fontSize: 40,
    lineHeight: 50,
    letterSpacing: 3,
    textAlign: 'center',
    color: colors.textOnDark,
  },
  tagline: {
    fontFamily: fonts.medium,
    fontSize: 13,
    textAlign: 'center',
    color: colors.textMuted,
    letterSpacing: 0.2,
  },
  footer: { position: 'absolute', bottom: 56, alignItems: 'center', gap: spacing.sm },
  dots: { flexDirection: 'row', gap: 6 },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.backgroundElevated,
  },
  footerText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
});
