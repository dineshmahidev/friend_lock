import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/common/Avatar';
import { EmptyState, LoadingState } from '@/components/common/EmptyState';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { useAuth } from '@/features/auth/AuthProvider';
import { useAsync } from '@/hooks/useAsync';
import { isApiEnabled } from '@/services/api/client';
import {
  blockConversation,
  getConversation,
  markRead,
  receiveMockReply,
  sendMessage,
  setTyping as notifyTyping,
  uploadMedia,
} from '@/services/chat/chatService';
import { reportUser } from '@/services/users/userService';
import { startCall } from '@/services/calls/callService';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Message } from '@/types';

export default function ConversationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversationId = id ?? '';
  const { session } = useAuth();
  const myId = session?.userId ?? 'me';

  const { data, loading, error } = useAsync(() => getConversation(conversationId), [conversationId]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const recordStartRef = useRef<number>(0);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [typing, setTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);

  useEffect(() => {
    if (data) {
      setMessages(data.messages);
      setTyping(data.typing);
      void markRead(data.id);
    }
  }, [data]);

  // Poll while the screen is open so messages sent from another device appear.
  useEffect(() => {
    if (!isApiEnabled || !conversationId) return;

    const timer = setInterval(() => {
      getConversation(conversationId)
        .then((fresh) => {
          setMessages(fresh.messages);
          void markRead(conversationId);
        })
        .catch(() => undefined);
    }, 5000);

    return () => clearInterval(timer);
  }, [conversationId]);

  const scrollToEnd = useCallback(() => {
    listRef.current?.scrollToEnd({ animated: true });
  }, []);

  const deliver = useCallback(
    async (input: { kind: 'text' | 'image' | 'voice'; text?: string; imageUri?: string; audioUri?: string; durationSec?: number }) => {
      if (!conversationId) return;
      setSending(true);
      try {
        const sent = await sendMessage(conversationId, input);
        setMessages((current) => [...current, sent]);

        if (isApiEnabled) {
          void notifyTyping(conversationId, false);
          return;
        }

        setTyping(true);
        await notifyTyping(conversationId, true);
        const reply = await receiveMockReply(conversationId);
        setTyping(false);
        if (reply) setMessages((current) => [...current, reply]);
      } catch (sendError) {
        Alert.alert('Message not sent', sendError instanceof Error ? sendError.message : 'Try again.');
      } finally {
        setSending(false);
      }
    },
    [conversationId],
  );

  const onSend = () => {
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft('');
    void deliver({ kind: 'text', text: trimmed });
  };

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo access is off', 'Enable photo access to send an image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    try {
      const remoteUrl = await uploadMedia(result.assets[0].uri, 'image');
      void deliver({ kind: 'image', imageUri: remoteUrl });
    } catch (uploadError) {
      Alert.alert('Upload failed', uploadError instanceof Error ? uploadError.message : 'Try again.');
    }
  };

  const startRecording = async () => {
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Microphone access is off', 'Enable microphone access to record a voice note.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recordStartRef.current = Date.now();
      recorder.record();
      setRecording(true);
    } catch (recordError) {
      Alert.alert('Could not record', recordError instanceof Error ? recordError.message : 'Try again.');
    }
  };

  const stopRecording = async () => {
    setRecording(false);
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) return;
      const durationSec = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
      setSending(true);
      const remoteUrl = await uploadMedia(uri, 'audio');
      await deliver({ kind: 'voice', audioUri: remoteUrl, durationSec });
    } catch (recordError) {
      Alert.alert('Voice note not sent', recordError instanceof Error ? recordError.message : 'Try again.');
    } finally {
      setSending(false);
    }
  };

  const beginCall = async (type: 'voice' | 'video') => {
    if (!participant) return;
    try {
      const result = await startCall(participant.id, type);
      router.push({
        pathname: '/call/[id]',
        params: {
          id: result.roomName,
          kind: type === 'video' ? 'video' : 'audio',
          callId: result.callId,
          userId: participant.id,
          name: participant.name,
        },
      });
    } catch (callError) {
      Alert.alert('Call unavailable', callError instanceof Error ? callError.message : 'Try again.');
    }
  };

  const explainNativeFeature = (feature: string) => {
    Alert.alert(
      `${feature} is not available yet`,
      'Calling needs the LiveKit native module and a development build (PART B). ' +
        'The current app is Expo-only, so this button has no native handler.',
      [{ text: 'Got it' }],
    );
  };

  const openMenu = () => {
    const participantId = data?.participant.id;
    Alert.alert('Conversation options', undefined, [
      {
        text: 'Report user',
        onPress: () => {
          if (!participantId) return;
          Alert.alert('Report sent', 'Thanks — our team will review this profile.', [
            {
              text: 'OK',
              onPress: () => void reportUser(participantId, 'Reported from chat'),
            },
          ]);
        },
      },
      {
        text: 'Block user',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Block this person?', 'This removes the conversation from your list.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Block',
              style: 'destructive',
              onPress: () => {
                void blockConversation(conversationId).then(() => router.back());
              },
            },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <LoadingState label="Opening conversation…" />
      </SafeAreaView>
    );
  }

  if (error || !data) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <EmptyState
          icon="alert-circle-outline"
          title="Conversation unavailable"
          message={error ?? 'This chat does not exist anymore.'}
        />
      </SafeAreaView>
    );
  }

  const participant = data.participant;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.headerButton}
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={20} color={colors.textOnDark} />
          </Pressable>

          <Pressable
            style={styles.headerProfile}
            onPress={() =>
              Alert.alert(
                participant.name,
                `${participant.age} · ${participant.city}\n\n${participant.bio}`,
              )
            }
          >
            <Avatar uri={participant.photo} size={38} online={participant.online} />
            <View>
              <Text style={styles.headerName} numberOfLines={1}>
                {participant.name}
              </Text>
              <Text style={styles.headerStatus}>
                {typing ? 'typing…' : participant.online ? 'Online now' : 'Recently active'}
              </Text>
            </View>
          </Pressable>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => void beginCall('voice')}
              style={styles.headerButton}
              accessibilityLabel="Audio call"
            >
              <Ionicons name="call-outline" size={18} color={colors.textOnDark} />
            </Pressable>
            <Pressable
              onPress={() => void beginCall('video')}
              style={styles.headerButton}
              accessibilityLabel="Video call"
            >
              <Ionicons name="videocam-outline" size={19} color={colors.textOnDark} />
            </Pressable>
            <Pressable onPress={openMenu} style={styles.headerButton} accessibilityLabel="Options">
              <Ionicons name="ellipsis-horizontal" size={18} color={colors.textOnDark} />
            </Pressable>
          </View>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MessageBubble message={item} isMine={item.senderId === myId || item.senderId === 'me'} />
          )}
          contentContainerStyle={styles.messages}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToEnd}
          ListEmptyComponent={
            <EmptyState
              icon="hand-left-outline"
              title={`Say hi to ${participant.name}`}
              message={
                isApiEnabled
                  ? 'You matched. One message is all it takes.'
                  : 'You matched. One message is all it takes — this first hello is stored locally.'
              }
            />
          }
          ListFooterComponent={
            typing ? (
              <View style={styles.typingWrap}>
                <TypingIndicator />
              </View>
            ) : undefined
          }
        />

        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
          <Pressable
            onPress={pickPhoto}
            style={styles.attach}
            accessibilityLabel="Send a photo"
            disabled={sending}
          >
            <Ionicons name="add" size={22} color={colors.textPrimary} />
          </Pressable>

          <View style={styles.inputWrap}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={`Message ${participant.name}…`}
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              multiline
              maxLength={500}
            />
            <Pressable
              onPress={() => (recording ? void stopRecording() : void startRecording())}
              hitSlop={8}
              accessibilityLabel="Record a voice note"
            >
              <Ionicons
                name={recording ? 'stop-circle' : 'mic-outline'}
                size={20}
                color={recording ? colors.error : colors.textSecondary}
              />
            </Pressable>
          </View>

          <Pressable
            onPress={onSend}
            disabled={!draft.trim() || sending}
            style={[styles.send, (!draft.trim() || sending) && styles.sendDisabled]}
            accessibilityLabel="Send message"
          >
            <Ionicons name="arrow-up" size={20} color={colors.textOnDark} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.backgroundSecondary,
  },
  headerButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerProfile: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  headerName: { fontFamily: fonts.bold, fontSize: 15, color: colors.textOnDark },
  headerStatus: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  messages: { padding: spacing.md, paddingBottom: spacing.sm, flexGrow: 1 },
  typingWrap: { alignSelf: 'flex-start' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.backgroundSecondary,
  },
  attach: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrap: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14.5,
    color: colors.textOnDark,
    padding: 0,
    maxHeight: 88,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { backgroundColor: colors.backgroundElevated },
});
