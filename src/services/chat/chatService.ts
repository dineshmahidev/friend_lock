import { conversationSeeds, findUser } from '@/data/mock';
import { ApiError, apiRequest, isApiEnabled, mockRequest, sleep } from '@/services/api/client';

/** Uploads a chat attachment and returns its remote URL. */
export async function uploadMedia(uri: string, kind: 'image' | 'audio'): Promise<string> {
  if (!isApiEnabled) return uri;

  const form = new FormData();
  const name = uri.split('/').pop() ?? (kind === 'audio' ? 'voice.m4a' : 'photo.jpg');
  const extension = name.split('.').pop()?.toLowerCase() ?? (kind === 'audio' ? 'm4a' : 'jpg');
  const type =
    kind === 'audio'
      ? extension === 'wav'
        ? 'audio/wav'
        : 'audio/m4a'
      : extension === 'png'
        ? 'image/png'
        : 'image/jpeg';

  form.append('kind', kind);
  form.append('file', { uri, name, type } as unknown as Blob);

  const response = await apiRequest<{ url: string }>('/media', { method: 'POST', form });
  return response.url;
}
import type { Conversation, Message, MessageKind } from '@/types';

/**
 * Chat service. With the API enabled, conversations and messages come from Laravel
 * and the scripted reply is disabled. Mock mode keeps the in-memory conversation store
 * so the app still demonstrates the flow without a server.
 */

let conversations: Conversation[] = conversationSeeds.map((conversation) => ({
  ...conversation,
  messages: [...conversation.messages],
}));

let messageCounter = 100;

const REPLIES = [
  'That sounds like a plan 🙌',
  'Okay wait, tell me everything.',
  'I am in. Same place as last time?',
  'Sending you the location now.',
];

export async function getConversations(): Promise<Conversation[]> {
  if (isApiEnabled) {
    return apiRequest<Conversation[]>('/conversations');
  }

  return mockRequest(() => conversations, 320);
}

export async function getConversation(id: string): Promise<Conversation> {
  if (isApiEnabled) {
    return apiRequest<Conversation>(`/conversations/${id}`);
  }

  return mockRequest(() => {
    const conversation = conversations.find((item) => item.id === id);
    if (!conversation) throw new ApiError('Conversation not found.', 'not_found');
    return conversation;
  }, 260);
}

/** Opens (or creates) the conversation for a profile, used by Likes and Discover. */
export async function ensureConversation(userId: string): Promise<Conversation> {
  if (isApiEnabled) {
    return apiRequest<Conversation>('/conversations', {
      method: 'POST',
      body: { userId },
    });
  }

  const existing = conversations.find((item) => item.participant.id === userId);
  if (existing) return existing;

  const user = findUser(userId);
  if (!user) throw new ApiError('This profile is no longer available.', 'not_found');

  const conversation: Conversation = {
    id: `c-${userId}`,
    participant: user,
    lastMessage: 'Say hi 👋',
    lastMessageAt: new Date().toISOString(),
    unreadCount: 0,
    typing: false,
    messages: [],
  };
  conversations = [conversation, ...conversations];
  return mockRequest(() => conversation, 120);
}

type SendInput = {
  kind: MessageKind;
  text?: string;
  imageUri?: string;
  audioUri?: string;
  durationSec?: number;
};

export async function sendMessage(conversationId: string, input: SendInput): Promise<Message> {
  if (input.kind === 'text' && !input.text?.trim()) {
    throw new ApiError('Type a message first.', 'empty_message');
  }

  if (isApiEnabled) {
    return apiRequest<Message>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: {
        kind: input.kind,
        text: input.text?.trim(),
        imageUrl: input.imageUri && /^https?:\/\//i.test(input.imageUri) ? input.imageUri : undefined,
        audioUrl: input.audioUri && /^https?:\/\//i.test(input.audioUri) ? input.audioUri : undefined,
        durationSec: input.durationSec,
      },
    });
  }

  const conversation = conversations.find((item) => item.id === conversationId);
  if (!conversation) throw new ApiError('Conversation not found.', 'not_found');

  messageCounter += 1;
  const message: Message = {
    id: `m${messageCounter}`,
    conversationId,
    senderId: 'me',
    kind: input.kind,
    text: input.text?.trim(),
    imageUri: input.imageUri,
    audioUri: input.audioUri,
    durationSec: input.durationSec,
    createdAt: new Date().toISOString(),
    status: 'sent',
  };

  conversation.messages = [...conversation.messages, message];
  conversation.lastMessage = previewFor(message);
  conversation.lastMessageAt = message.createdAt;

  await sleep(120);
  return message;
}

/**
 * Mock-only scripted incoming message. Returns null when a real API is connected so
 * the UI never fabricates a reply from another person.
 */
export async function receiveMockReply(conversationId: string): Promise<Message | null> {
  if (isApiEnabled) return null;

  await sleep(1400);
  const conversation = conversations.find((item) => item.id === conversationId);
  if (!conversation) throw new ApiError('Conversation not found.', 'not_found');

  messageCounter += 1;
  const message: Message = {
    id: `m${messageCounter}`,
    conversationId,
    senderId: conversation.participant.id,
    kind: 'text',
    text: REPLIES[messageCounter % REPLIES.length],
    createdAt: new Date().toISOString(),
    status: 'sent',
  };

  conversation.messages = [...conversation.messages, message];
  conversation.lastMessage = previewFor(message);
  conversation.lastMessageAt = message.createdAt;
  conversation.typing = false;
  return message;
}

export async function markRead(conversationId: string): Promise<void> {
  if (isApiEnabled) {
    await apiRequest(`/conversations/${conversationId}/read`, { method: 'POST' });
    return;
  }

  const conversation = conversations.find((item) => item.id === conversationId);
  if (conversation) conversation.unreadCount = 0;
}

export async function setTyping(conversationId: string, typing: boolean): Promise<void> {
  if (isApiEnabled) {
    await apiRequest(`/conversations/${conversationId}/typing`, {
      method: 'POST',
      body: { typing },
    });
    return;
  }

  const conversation = conversations.find((item) => item.id === conversationId);
  if (conversation) conversation.typing = typing;
}

export async function blockConversation(conversationId: string): Promise<void> {
  if (isApiEnabled) {
    await apiRequest(`/conversations/${conversationId}`, { method: 'DELETE' });
    return;
  }

  conversations = conversations.filter((item) => item.id !== conversationId);
  await mockRequest(() => undefined, 300);
}

function previewFor(message: Message): string {
  if (message.kind === 'image') return 'Photo';
  if (message.kind === 'voice') return 'Voice message';
  return message.text ?? '';
}
