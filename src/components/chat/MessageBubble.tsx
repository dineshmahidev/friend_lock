import Ionicons from '@expo/vector-icons/Ionicons';
import { useAudioPlayer } from 'expo-audio';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, gradients, radius, spacing } from '@/theme';
import type { Message } from '@/types';
import { formatDuration, formatTime } from '@/utils/format';

type MessageBubbleProps = {
  message: Message;
  isMine: boolean;
};

export function MessageBubble({ message, isMine }: MessageBubbleProps) {
  const player = useAudioPlayer(message.kind === 'voice' && message.audioUri ? message.audioUri : null);
  const playVoice = () => {
    try {
      player.seekTo(0);
      player.play();
    } catch {
      // ignore
    }
  };

  const bubbleStyle = [
    styles.bubble,
    isMine ? styles.mineBubble : styles.theirsBubble,
    message.kind !== 'text' && styles.mediaBubble,
  ];

  return (
    <View style={[styles.row, isMine ? styles.rowMine : styles.rowTheirs]}>
      <View style={bubbleStyle}>
        {message.kind === 'text' ? (
          isMine ? (
            <LinearGradient
              colors={gradients.brand}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradient}
            >
              <Text style={[styles.text, styles.mineText]}>{message.text}</Text>
            </LinearGradient>
          ) : (
            <Text style={styles.text}>{message.text}</Text>
          )
        ) : null}

        {message.kind === 'image' && message.imageUri ? (
          <Image
            source={{ uri: message.imageUri }}
            style={styles.image}
            contentFit="cover"
            transition={180}
          />
        ) : null}

        {message.kind === 'voice' ? (
          <Pressable onPress={playVoice} style={styles.voice}>
            <View style={[styles.play, isMine ? styles.playMine : styles.playTheirs]}>
              <Ionicons
                name="play"
                size={14}
                color={isMine ? colors.textOnDark : colors.textPrimary}
              />
            </View>
            <View style={styles.waveform}>
              {[8, 14, 20, 11, 16, 9, 18, 13, 7, 15, 10, 17].map((height, index) => (
                <View
                  key={index}
                  style={[
                    styles.waveBar,
                    {
                      height,
                      backgroundColor: isMine ? 'rgba(255,255,255,0.85)' : colors.textMuted,
                    },
                  ]}
                />
              ))}
            </View>
            <Text style={[styles.duration, isMine && { color: 'rgba(255,255,255,0.9)' }]}>
              {formatDuration(message.durationSec ?? 0)}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.metaRow, isMine ? { justifyContent: 'flex-end' } : null]}>
        <Text style={styles.time}>{formatTime(message.createdAt)}</Text>
        {isMine ? (
          <Ionicons
            name={message.status === 'read' ? 'checkmark-done' : 'checkmark'}
            size={13}
            color={message.status === 'read' ? colors.accentCyan : colors.textMuted}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginBottom: spacing.sm, maxWidth: '82%' },
  rowMine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  rowTheirs: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { borderRadius: radius.lg, overflow: 'hidden' },
  mineBubble: { borderBottomRightRadius: 6 },
  theirsBubble: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 6,
  },
  mediaBubble: { padding: 0 },
  gradient: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 1 },
  text: {
    fontFamily: fonts.regular,
    fontSize: 14.5,
    lineHeight: 21,
    color: colors.textPrimary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 1,
  },
  mineText: { color: colors.textOnDark, paddingHorizontal: 0, paddingVertical: 0 },
  image: { width: 210, height: 160 },
  voice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  play: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playMine: { backgroundColor: 'rgba(255,255,255,0.24)' },
  playTheirs: { backgroundColor: colors.surfaceSecondary },
  waveform: { flexDirection: 'row', alignItems: 'center', gap: 2.5 },
  waveBar: { width: 3, borderRadius: 2 },
  duration: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  time: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.textMuted },
});
