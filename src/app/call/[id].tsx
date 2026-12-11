import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/common/Avatar';
import { VideoTrack, VideoView } from '@livekit/react-native';
import { apiRequest, isApiEnabled } from '@/services/api/client';
import { logCall } from '@/services/calls/callService';
import { colors, fill, fonts, gradients, layout, radius, spacing, typography } from '@/theme';
import type { CallType } from '@/types';
import type { CallKind } from '@/native/communication/livekitGateway';
import { formatDuration } from '@/utils/format';
import { livekitGateway, type CallSnapshot } from '@/native/communication/livekitGateway';

function kindToType(kind: string | undefined): CallType {
  return kind === 'video' ? 'video' : 'voice';
}

export default function CallScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    id: string;
    kind?: string;
    callId?: string;
    userId?: string;
    name?: string;
    incoming?: string;
  }>();

  const roomName = params.id ?? '';
  const kind: CallKind = params.kind === 'video' ? 'video' : 'audio';
  const callType = kindToType(params.kind);
  const isIncoming = params.incoming === '1';
  const otherUserId = params.userId ?? '';
  const otherName = params.name ?? 'Friend';
  const callId = params.callId ?? '';

  const [accepted, setAccepted] = useState(!isIncoming);
  const [snapshot, setSnapshot] = useState<CallSnapshot>(livekitGateway.getSnapshot());
  const [seconds, setSeconds] = useState(0);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const endedRef = useRef(false);

  useEffect(() => {
    const unsubscribe = livekitGateway.subscribe((next) => {
      setSnapshot(next);
      if (next.startedAt) startedAtRef.current = next.startedAt;
    });
    return unsubscribe;
  }, []);

  // Tick the timer while connected.
  useEffect(() => {
    if (snapshot.state !== 'connected') return;
    const timer = setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [snapshot.state]);

  // Outgoing: connect immediately. Incoming: connect after accept.
  useEffect(() => {
    if (!accepted || !roomName) return;
    let cancelled = false;

    (async () => {
      setConnecting(true);
      setError(null);
      try {
        await livekitGateway.connect(kind, roomName);
        if (cancelled) await livekitGateway.disconnect();
      } catch (connectError) {
        if (!cancelled) {
          setError(connectError instanceof Error ? connectError.message : 'Could not connect.');
        }
      } finally {
        if (!cancelled) setConnecting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accepted, roomName]);

  // Outgoing auto-cancel if nobody joins within 45s.
  useEffect(() => {
    if (isIncoming || !accepted || !callId) return;
    const timer = setTimeout(() => {
      if (endedRef.current) return;
      void endCall('missed');
    }, 45000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accepted, isIncoming, callId]);

  const endCall = async (status: 'ended' | 'missed' | 'rejected' | 'cancelled' = 'ended') => {
    if (endedRef.current) return;
    endedRef.current = true;

    const duration = startedAtRef.current
      ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
      : seconds;

    await livekitGateway.disconnect();

    if (isApiEnabled && otherUserId) {
      try {
        if (callId) {
          await logCall({
            userId: otherUserId,
            type: callType,
            direction: isIncoming ? 'incoming' : 'outgoing',
            callId,
            status,
            durationSec: duration,
            roomName,
          });
          // best-effort: also update the invite row when possible
          try {
            await apiRequest(`/calls/${callId}/log`, { method: 'POST' }).catch(() => undefined);
          } catch {
            // ignore
          }
        } else {
          await logCall({
            userId: otherUserId,
            type: callType,
            direction: isIncoming ? 'incoming' : 'outgoing',
            callId,
            status,
            durationSec: duration,
            roomName,
          });
        }
      } catch {
        // ignore logging failures
      }
    }

    if (isIncoming && !accepted) {
      try {
        if (callId) await apiRequest(`/calls/${callId}/decline`, { method: 'POST' });
      } catch {
        // ignore
      }
    } else if (!isIncoming && status !== 'ended') {
      try {
        if (callId) await apiRequest(`/calls/${callId}/cancel`, { method: 'POST' });
      } catch {
        // ignore
      }
    }

    router.back();
  };

  const acceptCall = async () => {
    setConnecting(true);
    setError(null);
    try {
      if (callId) {
        await apiRequest(`/calls/${callId}/accept`, { method: 'POST' }).catch(() => undefined);
      }
      setAccepted(true);
    } catch (acceptError) {
      setError(acceptError instanceof Error ? acceptError.message : 'Could not accept.');
      setConnecting(false);
    }
  };

  const declineCall = async () => {
    endedRef.current = true;
    if (callId) {
      try {
        await apiRequest(`/calls/${callId}/decline`, { method: 'POST' });
      } catch {
        // ignore
      }
    }
    await livekitGateway.disconnect();
    router.back();
  };

  const toggleMute = async () => {
    await livekitGateway.setMicrophoneEnabled(!snapshot.microphoneEnabled).catch(() => undefined);
  };

  const toggleCamera = async () => {
    await livekitGateway.setCameraEnabled(!snapshot.cameraEnabled).catch(() => undefined);
  };

  const showRoutes = async () => {
    try {
      await (await import('@livekit/react-native')).AudioSession.showAudioRoutePicker();
    } catch {
      // ignore
    }
  };

  const connected = snapshot.state === 'connected';
  const remoteTrack = snapshot.remoteVideoTrack;
  const localTrack = snapshot.localVideoTrack;

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.brandDeep} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.top}>
          <Text style={styles.kindLabel}>
            {kind === 'video' ? 'VIDEO CALL' : 'VOICE CALL'}
          </Text>
          <Text style={styles.name}>{otherName}</Text>
          <Text style={styles.status}>
            {error
              ? error
              : connecting
                ? 'Connecting…'
                : isIncoming && !accepted
                  ? 'Ringing…'
                  : connected
                    ? formatDuration(seconds)
                    : snapshot.state === 'reconnecting'
                      ? 'Reconnecting…'
                      : 'Waiting…'}
          </Text>
        </View>

        {kind === 'video' ? (
          <View style={styles.videoStage}>
            {remoteTrack ? (
              <VideoView videoTrack={remoteTrack} style={styles.remoteVideo} objectFit="cover" />
            ) : (
              <View style={styles.remotePlaceholder}>
                <Avatar uri="" label={otherName} size={96} />
                <Text style={styles.placeholderText}>Waiting for video…</Text>
              </View>
            )}
            {localTrack ? (
              <VideoView videoTrack={localTrack} style={styles.localVideo} objectFit="cover" mirror />
            ) : null}
          </View>
        ) : (
          <View style={styles.voiceStage}>
            <Avatar uri="" label={otherName} size={120} ring ringColor="rgba(255,255,255,0.4)" />
            <Text style={styles.voiceHint}>
              {connected ? 'Connected' : isIncoming && !accepted ? 'Incoming call' : 'Calling…'}
            </Text>
          </View>
        )}

        <View style={[styles.controls, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          {isIncoming && !accepted ? (
            <>
              <Pressable onPress={declineCall} style={[styles.control, styles.decline]}>
                <Ionicons name="close" size={26} color="#fff" />
              </Pressable>
              <Pressable onPress={acceptCall} style={[styles.control, styles.accept]}>
                <Ionicons name={kind === 'video' ? 'videocam' : 'call'} size={24} color="#fff" />
              </Pressable>
            </>
          ) : (
            <>
              <Pressable onPress={toggleMute} style={[styles.control, snapshot.microphoneEnabled && styles.controlActive]}>
                <Ionicons name={snapshot.microphoneEnabled ? 'mic' : 'mic-off'} size={20} color="#fff" />
              </Pressable>
              {kind === 'video' ? (
                <Pressable onPress={toggleCamera} style={[styles.control, snapshot.cameraEnabled && styles.controlActive]}>
                  <Ionicons name={snapshot.cameraEnabled ? 'videocam' : 'videocam-off'} size={20} color="#fff" />
                </Pressable>
              ) : (
                <Pressable onPress={showRoutes} style={styles.control}>
                  <Ionicons name="volume-high" size={20} color="#fff" />
                </Pressable>
              )}
              <Pressable onPress={() => void endCall('ended')} style={[styles.control, styles.end]}>
                <Ionicons name="call" size={22} color="#fff" />
              </Pressable>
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
  top: { alignItems: 'center', paddingTop: spacing.xl, gap: 4 },
  kindLabel: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 2, color: colors.textMuted },
  name: { ...typography.h1, color: colors.textOnDark },
  status: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  videoStage: { flex: 1, margin: spacing.md, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.4)' },
  remoteVideo: { width: '100%', height: '100%' },
  remotePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  placeholderText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  localVideo: { position: 'absolute', right: spacing.sm, bottom: spacing.sm, width: 110, height: 150, borderRadius: radius.md, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  voiceStage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  voiceHint: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg, paddingTop: spacing.md },
  control: { width: 62, height: 62, borderRadius: 31, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  controlActive: { backgroundColor: colors.primary },
  accept: { backgroundColor: colors.success },
  decline: { backgroundColor: colors.error },
  end: { backgroundColor: colors.error, transform: [{ rotate: '135deg' }] },
});
