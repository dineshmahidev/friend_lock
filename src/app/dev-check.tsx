import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MockBadge } from '@/components/common/MockBadge';
import { ScreenHeader } from '@/components/common/ScreenHeader';
import { envChecklist } from '@/config/env';
import { colors, fonts, layout, radius, shadows, spacing, typography } from '@/theme';

type ModuleRow = {
  name: string;
  package: string;
  purpose: string;
  /** Requires a custom dev build (not available in Expo Go). */
  native: boolean;
};

const MODULES: ModuleRow[] = [
  { name: 'Dev client', package: 'expo-dev-client', purpose: 'Load this bundle in a custom build', native: true },
  { name: 'Push notifications', package: 'expo-notifications', purpose: 'Likes, messages, room invites', native: true },
  { name: 'Location', package: 'expo-location', purpose: 'Distance radius / nearby discovery', native: true },
  { name: 'Secure storage', package: 'expo-secure-store', purpose: 'Auth token in the device keychain', native: true },
  { name: 'Play Billing', package: 'expo-iap', purpose: 'Coin and wallet purchases', native: true },
  { name: 'Media library', package: 'expo-image-picker', purpose: 'Profile photos', native: true },
  { name: 'Media playback', package: 'expo-audio (not installed)', purpose: 'Call ringtone once calls ship', native: true },
];

export default function DevCheckScreen() {
  const checklist = envChecklist();
  const missing = checklist.filter((entry) => entry.required && !entry.present);
  const environment = Constants.executionEnvironment ?? 'unknown';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Environment" subtitle="Debug-only configuration check" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.banner}>
          <MockBadge label="DEBUG" />
          <Text style={styles.bannerText}>
            {environment === 'bare'
              ? 'Running inside a custom dev build — native modules are linked.'
              : 'Running in Expo Go or web: native modules above are NOT linked here. Use the Codemagic debug APK.'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Client keys ({checklist.length - checklist.filter((e) => !e.present).length}/{checklist.length} set)
          </Text>
          <View style={styles.card}>
            {checklist.map((entry, index) => (
              <View key={entry.key} style={[styles.row, index < checklist.length - 1 && styles.divider]}>
                <Ionicons
                  name={entry.present ? 'checkmark-circle' : entry.required ? 'close-circle' : 'ellipse-outline'}
                  size={18}
                  color={entry.present ? colors.success : entry.required ? colors.error : colors.textMuted}
                />
                <View style={styles.rowTexts}>
                  <Text style={styles.rowLabel}>{entry.label}</Text>
                  <Text style={styles.mono}>{entry.key}</Text>
                  <Text style={styles.rowHint}>
                    {entry.present ? 'Set' : 'Missing'} · {entry.affects}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {missing.length > 0 ? (
          <Text style={styles.warn}>
            {missing.length} required key{missing.length > 1 ? 's' : ''} missing. Add them to `.env` and rebuild —
            see docs/KEYS.md.
          </Text>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Native modules</Text>
          <View style={styles.card}>
            {MODULES.map((module, index) => (
              <View key={module.package} style={[styles.row, index < MODULES.length - 1 && styles.divider]}>
                <Ionicons name="cube-outline" size={18} color={colors.primaryDark} />
                <View style={styles.rowTexts}>
                  <Text style={styles.rowLabel}>{module.name}</Text>
                  <Text style={styles.mono}>{module.package}</Text>
                  <Text style={styles.rowHint}>{module.purpose}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Build</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowTexts}>
                <Text style={styles.rowLabel}>Execution environment</Text>
                <Text style={styles.rowHint}>{environment}</Text>
              </View>
            </View>
            <View style={[styles.row, styles.divider]}>
              <View style={styles.rowTexts}>
                <Text style={styles.rowLabel}>Version</Text>
                <Text style={styles.rowHint}>
                  {Constants.expoConfig?.version ?? '1.0.0'} · SDK {Constants.expoConfig?.sdkVersion ?? '58'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: layout.screenX, paddingBottom: spacing.xxl, gap: spacing.lg },
  banner: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'flex-start',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  bannerText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.textMuted,
  },
  section: { gap: spacing.xs },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    ...shadows.soft,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  rowTexts: { flex: 1, gap: 2 },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textPrimary },
  mono: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.primaryDark,
  },
  rowHint: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 16, color: colors.textSecondary },
  warn: {
    ...typography.body,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.error,
  },
});
