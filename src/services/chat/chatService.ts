import { conversationSeeds, findUser } from '@/data/mock';
import { ApiError, mockRequest, sleep } from '@/services/api/client';
import type { Conversation, Message, MessageKind } from '@/types';

/**
 * Mock chat. Messages live in memory only; there is no socket. The reply script below
 * stands in for a realtime server so the conversation UI can be reviewed end to end.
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
  return mockRequest(() => conversations, 320);
}

export async function getConversation(id: string): Promise<Conversation> {
  return mockRequest(() => {
    const conversation = conversations.find((item) => item.id === id);
    if (!conversation) throw new ApiError('Conversation not found.', 'not_found');
    return conversation;
  }, 260);
}

/** Opens (or creates) the mock conversation for a profile, used by Likes and Discover. */
export async function ensureConversation(userId: string): Promise<Conversation> {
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
  durationSec?: number;
};

export async function sendMessage(conversationId: string, input: SendInput): Promise<Message> {
  const conversation = conversations.find((item) => item.id === conversationId);
  if (!conversation) throw new ApiError('Conversation not found.', 'not_found');
  if (input.kind === 'text' && !input.text?.trim()) {
    throw new ApiError('Type a message first.', 'empty_message');
  }

  messageCounter += 1;
  const message: Message = {
    id: `m${messageCounter}`,
    conversationId,
    senderId: 'me',
    kind: input.kind,
    text: input.text?.trim(),
    imageUri: input.imageUri,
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

/** Scripted incoming message. Delete this when the Laravel websocket is wired up. */
export async function receiveMockReply(conversationId: string): Promise<Message> {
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
  const conversation = conversations.find((item) => item.id === conversationId);
  if (conversation) conversation.unreadCount = 0;
}

export async function setTyping(conversationId: string, typing: boolean): Promise<void> {
  const conversation = conversations.find((item) => item.id === conversationId);
  if (conversation) conversation.typing = typing;
}

export async function blockConversation(conversationId: string): Promise<void> {
  conversations = conversations.filter((item) => item.id !== conversationId);
  await mockRequest(() => undefined, 300);
}

function previewFor(message: Message): string {
  if (message.kind === 'image') return 'Photo';
  if (message.kind === 'voice') return 'Voice message';
  return message.text ?? '';
}
