import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/common/Avatar';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { MockBadge } from '@/components/common/MockBadge';
import { useAsync } from '@/hooks/useAsync';
import { currentUser } from '@/data/mock';
import { getRoom, joinRoom, leaveRoom } from '@/services/live/liveService';
import { livekitGateway } from '@/native/communication/livekitGateway';
import { colors, fill, fonts, gradients, layout, radius, shadows, spacing, typography } from '@/theme';
import { formatCount } from '@/utils/format';

export default function LiveRoomScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const roomId = id ?? '';

  const { data, loading, error } = useAsync(() => getRoom(roomId), [roomId]);
  const [micOn, setMicOn] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [joined, setJoined] = useState(false);
  const [audioConnected, setAudioConnected] = useState(false);

  useEffect(() => {
    if (!data) return;
    let cancelled = false;
    (async () => {
      try {
        const result = await joinRoom(data.id);
        if (cancelled) return;
        setJoined(true);
        if (result.livekit?.token && result.livekit?.url && result.livekit?.roomName) {
          try {
            await livekitGateway.connect('room', result.livekit.roomName);
            if (!cancelled) setAudioConnected(true);
          } catch {
            // keep preview mode
          }
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
      void leaveRoom(data.id);
      void livekitGateway.disconnect();
    };
  }, [data]);

  const exit = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/live');
  };

  const micPress = async () => {
    const next = !micOn;
    setMicOn(next);
    if (audioConnected) {
      await livekitGateway.setMicrophoneEnabled(next).catch(() => undefined);
    } else if (next) {
      Alert.alert(
        'Microphone is a mock toggle',
        'Live audio is not connected in this build (LiveKit keys or native build missing).',
      );
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <LoadingState label="Joining the room…" />
      </SafeAreaView>
    );
  }

  if (error || !data) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <EmptyState
          icon="radio-outline"
          title="Room unavailable"
          message={error ?? 'This room has ended.'}
        />
      </SafeAreaView>
    );
  }

  const audience = [currentUser, ...data.hosts];

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.brandDeep} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(20,19,26,0.1)', 'rgba(20,19,26,0.96)']} style={styles.fade} />

      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable onPress={exit} style={styles.circleButton} accessibilityLabel="Leave room">
            <Ionicons name="chevron-down" size={20} color={colors.textOnDark} />
          </Pressable>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>{data.isLive ? 'LIVE' : 'STARTING'}</Text>
          </View>
          <Pressable
            onPress={() => Alert.alert('Share room', 'Invites will use deep links with the backend.')}
            style={styles.circleButton}
            accessibilityLabel="Share room"
          >
            <Ionicons name="share-outline" size={19} color={colors.textOnDark} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heading}>
            <Text style={styles.category}>
              {data.category.replace('-', ' ').toUpperCase()} · {formatCount(data.listeners)} listening
            </Text>
            <Text style={styles.title}>{data.title}</Text>
            <Text style={styles.topic}>{data.topic}</Text>
            <View style={styles.badges}>
              <MockBadge label="MOCK AUDIO" />
              <Text style={styles.joinedText}>
                {joined ? 'You joined as a listener' : 'Joining…'}
              </Text>
            </View>
          </View>

          <View style={styles.stage}>
            {data.hosts.map((host, index) => (
              <View key={host.id} style={styles.stageTile}>
                <Image source={{ uri: host.photo }} style={styles.stageImage} contentFit="cover" />
                <LinearGradient colors={gradients.cardOverlay} style={styles.stageScrim} />
                <View style={styles.stageFooter}>
                  <Text style={styles.stageName} numberOfLines={1}>
                    {host.name}
                  </Text>
                  <View style={styles.micBadge}>
                    <Ionicons
                      name={index === 0 ? 'mic' : 'mic-off'}
                      size={11}
                      color={colors.textOnDark}
                    />
                  </View>
                </View>
                {index === 0 ? (
                  <View style={styles.hostTag}>
                    <Text style={styles.hostTagText}>HOST</Text>
                  </View>
                ) : null}
              </View>
            ))}

            <View style={styles.stageTile}>
              <View style={styles.emptyTile}>
                <Ionicons name="people-outline" size={24} color={colors.textMuted} />
                <Text style={styles.emptyTileText}>+{formatCount(data.listeners - 1)} listening</Text>
              </View>
            </View>
          </View>

          <View style={styles.audienceCard}>
            <Text style={styles.audienceTitle}>On stage</Text>
            <View style={styles.audienceRow}>
              {audience.map((person, index) => (
                <View key={`${person.id}-${index}`} style={styles.audienceItem}>
                  <Avatar uri={person.photo} size={44} ring ringColor="rgba(255,255,255,0.5)" />
                  <Text style={styles.audienceName} numberOfLines={1}>
                    {person.id === 'me' ? 'You' : person.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.note}>
            <Ionicons name="information-circle-outline" size={15} color={colors.textMuted} />
            <Text style={styles.noteText}>
              Audio, mic streaming and stage controls are wired to LiveKit in PART B. Everything
              on this screen is a mock preview.
            </Text>
          </View>
        </ScrollView>

        <View style={[styles.controls, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <Pressable
            onPress={micPress}
            style={[styles.control, micOn && styles.controlActive]}
            accessibilityLabel={micOn ? 'Mute microphone' : 'Unmute microphone'}
          >
            <Ionicons
              name={micOn ? 'mic' : 'mic-off'}
              size={20}
              color={micOn ? colors.textOnDark : colors.textMuted}
            />
          </Pressable>

          <Pressable
            onPress={() => setHandRaised((value) => !value)}
            style={[styles.control, handRaised && styles.handActive]}
            accessibilityLabel="Raise hand"
          >
            <Ionicons
              name="hand-left-outline"
              size={20}
              color={handRaised ? colors.textPrimary : colors.textMuted}
            />
          </Pressable>

          <Pressable onPress={exit} style={styles.leave} accessibilityLabel="Leave room">
            <Ionicons name="call" size={20} color={colors.textOnDark} />
            <Text style={styles.leaveText}>Leave</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  fade: { ...fill, top: '35%' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xs,
  },
  circleButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(20,19,26,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(20,19,26,0.4)',
    paddingHorizontal: spacing.sm,
    height: 26,
    borderRadius: radius.pill,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accentCoral },
  liveText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1, color: colors.textOnDark },
  content: { paddingHorizontal: layout.screenX, paddingTop: spacing.lg, paddingBottom: 130 },
  heading: { gap: 4 },
  category: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: colors.textMuted },
  title: { ...typography.h1 },
  topic: { fontFamily: fonts.regular, fontSize: 13.5, color: 'rgba(255,255,255,0.8)' },
  badges: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xxs },
  joinedText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  stage: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  stageTile: {
    width: '47.5%',
    aspectRatio: 0.86,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)',
    ...shadows.soft,
  },
  stageImage: { width: '100%', height: '100%' },
  stageScrim: { ...fill, top: '45%' },
  stageFooter: {
    position: 'absolute',
    left: spacing.xs,
    right: spacing.xs,
    bottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stageName: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.textOnDark, flex: 1 },
  micBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(20,19,26,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostTag: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    backgroundColor: colors.accentCoral,
    paddingHorizontal: spacing.xs,
    height: 18,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  hostTagText: { fontFamily: fonts.bold, fontSize: 8.5, color: colors.textOnDark, letterSpacing: 0.6 },
  emptyTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
  },
  emptyTileText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  audienceCard: {
    marginTop: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  audienceTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.textOnDark },
  audienceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  audienceItem: { alignItems: 'center', gap: 4, width: 56 },
  audienceName: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.textMuted },
  note: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.lg,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  noteText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
  },
  controls: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    paddingHorizontal: layout.screenX,
    backgroundColor: 'rgba(24,23,30,0.85)',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  control: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlActive: { backgroundColor: colors.primary },
  handActive: { backgroundColor: colors.surface },
  leave: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 50,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.error,
    marginLeft: 'auto',
  },
  leaveText: { fontFamily: fonts.bold, fontSize: 14, color: colors.textOnDark },
});
