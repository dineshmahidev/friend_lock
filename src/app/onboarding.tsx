import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { useAuth } from '@/features/auth/AuthProvider';
import { slides } from '@/features/onboarding/slides';
import { colors, fonts, gradients, layout, radius, shadows, spacing, typography } from '@/theme';

const { width } = Dimensions.get('window');
const MAIN_WIDTH = Math.min(width * 0.56, 240);

export default function OnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding, signInDemo } = useAuth();
  const [index, setIndex] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const slide = slides[index];

  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 380, useNativeDriver: true }).start();
  }, [index, fade]);

  const finish = () => {
    completeOnboarding();
    router.replace('/(auth)/login');
  };

  /** Test shortcut: Skip jumps straight to the home feed with the demo profile. */
  const skip = async () => {
    try {
      await signInDemo();
      router.replace('/(tabs)');
    } catch {
      // Demo account unavailable (API offline) — stay here so the user can retry.
    }
  };

  const next = () => {
    if (index === slides.length - 1) {
      finish();
      return;
    }
    setIndex((value) => value + 1);
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.stage} style={StyleSheet.absoluteFill} />
      <View style={styles.glowPink} />
      <View style={styles.glowCyan} />

      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <LinearGradient colors={gradients.brand} style={styles.brandMark}>
              <Ionicons name="lock-closed" size={14} color={colors.textOnDark} />
            </LinearGradient>
            <Text style={styles.brandText}>FRIEND LOCK</Text>
          </View>
          <Pressable onPress={() => void skip()} hitSlop={10} accessibilityRole="button" accessibilityLabel="Skip intro and open the home feed">
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        </View>

        <Animated.View style={[styles.collage, { opacity: fade }]}>
          <View style={styles.collageBack} />

          <View style={[styles.mainWrap]}>
            <Image source={{ uri: slide.photos[0] }} style={styles.mainPhoto} contentFit="cover" transition={260} />
          </View>

          <View style={[styles.smallWrap, styles.smallTop]}>
            <Image
              source={{ uri: slide.photos[1] }}
              style={styles.smallPhoto}
              contentFit="cover"
              transition={260}
            />
          </View>

          <View style={[styles.smallWrap, styles.smallBottom]}>
            <Image
              source={{ uri: slide.photos[2] }}
              style={styles.smallPhoto}
              contentFit="cover"
              transition={260}
            />
          </View>
        </Animated.View>

        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />

          <Animated.View style={{ opacity: fade }}>
            <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
            <Text style={styles.title}>{slide.title}</Text>
            <Text style={styles.description}>{slide.description}</Text>
          </Animated.View>

          <View style={styles.footer}>
            <View style={styles.dots}>
              {slides.map((item, dotIndex) => (
                <View
                  key={item.id}
                  style={[styles.dot, dotIndex === index && styles.dotActive]}
                />
              ))}
            </View>
            <PrimaryButton
              label={index === slides.length - 1 ? 'Get started' : 'Continue'}
              onPress={next}
              icon={index === slides.length - 1 ? 'arrow-forward' : undefined}
              style={styles.cta}
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  glowPink: {
    position: 'absolute',
    top: -80,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(232, 74, 174, 0.20)',
  },
  glowCyan: {
    position: 'absolute',
    top: 220,
    left: -120,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(39, 198, 232, 0.14)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.sm,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  brandMark: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { fontFamily: fonts.extrabold, fontSize: 13, letterSpacing: 1.8, color: colors.textOnDark },
  skip: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  collage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xs,
  },
  collageBack: {
    position: 'absolute',
    top: '12%',
    left: layout.screenX + 6,
    width: MAIN_WIDTH * 0.92,
    height: '72%',
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.06)',
    transform: [{ rotate: '-7deg' }],
  },
  mainWrap: {
    width: MAIN_WIDTH,
    aspectRatio: 0.74,
    borderRadius: radius.lg,
    overflow: 'hidden',
    transform: [{ rotate: '-4deg' }],
    ...shadows.card,
  },
  mainPhoto: { width: '100%', height: '100%' },
  smallWrap: {
    position: 'absolute',
    width: MAIN_WIDTH * 0.58,
    aspectRatio: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: colors.surface,
    ...shadows.soft,
  },
  smallTop: { top: '8%', right: layout.screenX - 4, transform: [{ rotate: '7deg' }] },
  smallBottom: { bottom: '8%', right: layout.screenX + 6, transform: [{ rotate: '-6deg' }] },
  smallPhoto: { width: '100%', height: '100%' },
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
  eyebrow: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: colors.primary,
    marginBottom: 6,
  },
  title: { ...typography.h1, color: colors.textPrimary, letterSpacing: -0.6 },
  description: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  footer: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dots: { flexDirection: 'row', gap: 6, flex: 1 },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.surfaceMuted,
  },
  dotActive: { width: 22, backgroundColor: colors.primary },
  cta: { flex: 1, maxWidth: 220 },
});
