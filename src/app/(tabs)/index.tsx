import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/buttons/IconButton';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { Chip } from '@/components/common/Chip';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { MockBadge } from '@/components/common/MockBadge';
import { SearchBar } from '@/components/common/SearchBar';
import { ProfileCard } from '@/components/cards/ProfileCard';
import { GENDER_FILTERS, getInterest, INTERESTS } from '@/constants/interests';
import { currentUser } from '@/data/mock';
import { useDiscoverFeed } from '@/features/discover/useDiscoverFeed';
import { isApiEnabled } from '@/services/api/client';
import { colors, fonts, layout, radius, shadows, spacing, typography } from '@/theme';

const { width, height } = Dimensions.get('window');
const FALLBACK_CARD_HEIGHT = Math.min(430, Math.round(height * 0.46));

export default function DiscoverScreen() {
  const router = useRouter();
  const feed = useDiscoverFeed();
  const [showFilters, setShowFilters] = useState(false);
  const [stageHeight, setStageHeight] = useState(0);

  const translateX = useRef(new Animated.Value(0)).current;
  const enter = useRef(new Animated.Value(1)).current;
  const busy = useRef(false);

  const current = feed.current;

  // Card height follows the available stage so small phones never overflow.
  const cardHeight =
    stageHeight > 0
      ? Math.max(240, Math.min(430, stageHeight - 26))
      : FALLBACK_CARD_HEIGHT;

  useEffect(() => {
    enter.setValue(0);
    Animated.timing(enter, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [current?.id, enter]);

  const swipe = (direction: 1 | -1) => {
    if (!current || busy.current) return;
    busy.current = true;
    const userToResolve = current;

    Animated.timing(translateX, {
      toValue: direction * (width + 80),
      duration: 260,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      if (direction === 1) feed.like(userToResolve);
      else feed.pass(userToResolve);
      translateX.setValue(0);
      busy.current = false;
    });
  };

  const rotate = translateX.interpolate({
    inputRange: [-width, 0, width],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const saved = current ? feed.savedIds.includes(current.id) : false;
  const activeChips = INTERESTS.filter((interest) => feed.interests.includes(interest.id));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>FRIEND LOCK</Text>
          <Text style={styles.title} numberOfLines={1}>
            Find a Match
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push('/notifications')}
            style={({ pressed }) => [styles.headerButton, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Ionicons name="notifications-outline" size={20} color={colors.textOnDark} />
            <View style={styles.bellDot} />
          </Pressable>
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            accessibilityLabel="Your profile"
          >
            <Image source={{ uri: currentUser.photo }} style={styles.avatar} contentFit="cover" />
          </Pressable>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <SearchBar
          value={feed.query}
          onChangeText={feed.setQuery}
          onFilterPress={() => setShowFilters(true)}
          filterActive={feed.filtersActive}
        />
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <Chip
            label="Online now"
            selected={feed.onlineOnly}
            onPress={() => feed.setOnlineOnly(!feed.onlineOnly)}
            tone="outline"
            emoji="🟢"
          />
          {INTERESTS.slice(0, 7).map((interest) => (
            <Chip
              key={interest.id}
              label={interest.label}
              emoji={interest.emoji}
              selected={feed.interests.includes(interest.id)}
              onPress={() => feed.toggleInterest(interest.id)}
              tone="outline"
            />
          ))}
        </ScrollView>
      </View>

      <View
        style={styles.stage}
        onLayout={(event) => setStageHeight(event.nativeEvent.layout.height)}
      >
        {feed.loading && !current ? <LoadingState label="Finding people near you…" /> : null}

        {!feed.loading && feed.error ? (
          <EmptyState
            icon="cloud-offline-outline"
            title="Could not load profiles"
            message={feed.error}
          />
        ) : null}

        {!feed.loading && !feed.error && !current ? (
          <>
            <EmptyState
              icon="checkmark-done-outline"
              title="You are all caught up"
              message={
                feed.filtersActive
                  ? 'No one matches these filters. Try widening your interests.'
                  : 'You have seen everyone nearby. Check back a little later.'
              }
            />
            <PrimaryButton
              label={feed.filtersActive ? 'Clear filters' : 'Start over'}
              variant="dark"
              onPress={() => {
                feed.clearFilters();
                feed.startOver();
              }}
              style={styles.emptyCta}
            />
          </>
        ) : null}

        {current ? (
          <View style={styles.cardStage}>
            <View style={[styles.ghostCard, styles.ghostBack, { height: cardHeight }]} />
            <View style={[styles.ghostCard, styles.ghostMiddle, { height: cardHeight }]} />

            <Animated.View
              style={[
                styles.cardWrap,
                {
                  opacity: enter,
                  transform: [
                    { translateX },
                    { rotate },
                    {
                      scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }),
                    },
                  ],
                },
              ]}
            >
              <ProfileCard
                user={current}
                height={cardHeight}
                saved={saved}
                onSave={() => feed.toggleSave(current)}
              />
            </Animated.View>
          </View>
        ) : null}
      </View>

      {current ? (
        <>
          <View style={styles.counterRow}>
            {!isApiEnabled ? <MockBadge label="MOCK FEED" /> : null}
            <Text style={styles.counterText}>
              {feed.stack.length} {feed.stack.length === 1 ? 'person' : 'people'} nearby
            </Text>
          </View>

          <View style={styles.actions}>
            <IconButton
              icon="close"
              variant="surface"
              size={58}
              iconSize={26}
              accessibilityLabel="Pass"
              onPress={() => swipe(-1)}
              iconColor={colors.textPrimary}
            />
            <IconButton
              icon="flash"
              variant="brand"
              size={68}
              iconSize={30}
              accessibilityLabel="Connect"
              onPress={() => swipe(1)}
            />
            <IconButton
              icon={saved ? 'heart' : 'heart-outline'}
              variant="surface"
              size={58}
              iconSize={24}
              accessibilityLabel={saved ? 'Remove from favourites' : 'Add to favourites'}
              onPress={() => feed.toggleSave(current)}
              iconColor={saved ? colors.primary : colors.textPrimary}
            />
          </View>

          <Text style={styles.hint} numberOfLines={1}>
            {current.online ? 'Active now · ' : ''}
            {current.locationShared ? `${current.distanceKm} km away` : 'Distance hidden'} ·{' '}
            {current.interests.slice(0, 2).map((id) => getInterest(id).label).join(' & ')}
          </Text>
        </>
      ) : null}

      <Modal
        visible={showFilters}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFilters(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setShowFilters(false)}>
          <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filters</Text>
              <Pressable onPress={() => setShowFilters(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </Pressable>
            </View>

            <Pressable
              onPress={() => feed.setOnlineOnly(!feed.onlineOnly)}
              style={styles.onlineRow}
            >
              <View style={[styles.checkbox, feed.onlineOnly && styles.checkboxActive]}>
                {feed.onlineOnly ? (
                  <Ionicons name="checkmark" size={13} color={colors.textOnDark} />
                ) : null}
              </View>
              <Text style={styles.onlineLabel}>Show people online right now</Text>
            </Pressable>

            <Text style={styles.sheetLabel}>Show me</Text>
            <View style={styles.genderRow}>
              {GENDER_FILTERS.map((item) => {
                const active = feed.gender === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => feed.setGender(item.id)}
                    style={[styles.genderOption, active && styles.genderOptionActive]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.genderLabel, active && styles.genderLabelActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sheetLabel}>Interests</Text>
            <View style={styles.filterGrid}>
              {INTERESTS.map((interest) => (
                <Chip
                  key={interest.id}
                  label={interest.label}
                  emoji={interest.emoji}
                  selected={feed.interests.includes(interest.id)}
                  onPress={() => feed.toggleInterest(interest.id)}
                  compact
                />
              ))}
            </View>

            <View style={styles.sheetFooter}>
              <PrimaryButton
                label="Reset"
                variant="light"
                onPress={feed.clearFilters}
                style={styles.resetButton}
              />
              <PrimaryButton
                label="Show results"
                onPress={() => setShowFilters(false)}
                style={styles.applyButton}
              />
            </View>

            <Text style={styles.sheetSummary}>
              {feed.gender === 'everyone'
                ? 'Everyone'
                : GENDER_FILTERS.find((item) => item.id === feed.gender)?.label}
              {feed.onlineOnly ? ' · Online only' : ''}
              {' · '}
              {activeChips.length > 0
                ? activeChips.map((item) => item.label).join(', ')
                : 'No interest filters'}
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
    paddingBottom: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xs,
  },
  headerText: { flex: 1, gap: 2, paddingRight: spacing.xs },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 2, color: colors.textMuted },
  title: { ...typography.h1, letterSpacing: -0.8 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.backgroundSecondary,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  searchWrap: { paddingHorizontal: layout.screenX, marginTop: spacing.md },
  chips: {
    paddingHorizontal: layout.screenX,
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  stage: { flex: 1, justifyContent: 'center', overflow: 'hidden' },
  cardStage: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: layout.screenX },
  ghostCard: {
    position: 'absolute',
    left: layout.screenX + 14,
    right: layout.screenX + 14,
    backgroundColor: 'rgba(255,255,255,0.35)',
    borderRadius: radius.lg,
  },
  ghostBack: { top: 22, transform: [{ scale: 0.9 }] },
  ghostMiddle: { top: 12, transform: [{ scale: 0.95 }], backgroundColor: 'rgba(255,255,255,0.6)' },
  cardWrap: { width: '100%' },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  counterText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenX,
    marginTop: spacing.sm,
  },
  hint: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: layout.screenX,
    marginTop: spacing.xs,
  },
  emptyCta: { alignSelf: 'center', paddingHorizontal: spacing.xl, marginTop: spacing.sm },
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
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  onlineLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textPrimary },
  genderRow: { flexDirection: 'row', gap: spacing.xs },
  genderOption: {
    flex: 1,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderOptionActive: { backgroundColor: colors.primary },
  genderLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textSecondary },
  genderLabelActive: { color: colors.textOnDark },
  sheetLabel: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  filterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sheetFooter: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs },
  resetButton: { flex: 1 },
  applyButton: { flex: 1.6 },
  sheetSummary: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.textSecondary },
});
