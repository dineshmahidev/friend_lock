export type InterestId =
  | 'travel'
  | 'music'
  | 'coffee'
  | 'gym'
  | 'movies'
  | 'gaming'
  | 'photography'
  | 'art'
  | 'food'
  | 'books'
  | 'yoga'
  | 'nightlife'
  | 'football'
  | 'tech'
  | 'pets'
  | 'fashion';

export type Gender = 'male' | 'female' | 'other';

export type Interest = {
  id: InterestId;
  label: string;
  emoji: string;
};

export type User = {
  id: string;
  name: string;
  age: number;
  bio: string;
  city: string;
  distanceKm: number;
  photo: string;
  photos: string[];
  interests: InterestId[];
  gender: Gender;
  online: boolean;
  verified: boolean;
  lastActive: string;
  /** Mocked local location permission flag used by the distance pill. */
  locationShared: boolean;
};

export type LikeType = 'received' | 'sent' | 'match';

export type LikeEntry = {
  id: string;
  user: User;
  type: LikeType;
  createdAt: string;
  isNew: boolean;
  /** Only available for premium members in the mock product rules. */
  premiumLocked: boolean;
};

export type MessageKind = 'text' | 'image' | 'voice';

export type MessageStatus = 'sending' | 'sent' | 'read';

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  kind: MessageKind;
  text?: string;
  imageUri?: string;
  audioUri?: string;
  durationSec?: number;
  createdAt: string;
  status: MessageStatus;
};

export type Conversation = {
  id: string;
  participant: User;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  typing: boolean;
  messages: Message[];
};

export type CallDirection = 'incoming' | 'outgoing' | 'missed';

export type CallType = 'voice' | 'video';

/** One row of the local call log. Real call signalling arrives with PART B. */
export type CallEntry = {
  id: string;
  user: User;
  direction: CallDirection;
  type: CallType;
  createdAt: string;
  /** 0 for missed calls. */
  durationSec: number;
  /** Present when the backend created a joinable LiveKit room. */
  roomName?: string;
  status?: 'ringing' | 'accepted' | 'ended' | 'missed' | 'rejected' | 'cancelled';
};

export type LiveRoomCategory = 'all' | 'music' | 'talk' | 'games' | 'wellness' | 'late-night';

export type LiveRoom = {
  id: string;
  title: string;
  topic: string;
  category: Exclude<LiveRoomCategory, 'all'>;
  hosts: User[];
  listeners: number;
  isLive: boolean;
  tags: string[];
};

export type AppNotification = {
  id: string;
  kind: 'like' | 'match' | 'message' | 'call' | 'room' | 'system';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  avatar?: string;
};

export type AuthSession = {
  phone: string;
  userId: string;
  profileComplete: boolean;
  /** Bearer token issued by the Laravel API. Absent in mock mode. */
  token?: string;
  user?: User;
};

export type ProfileDraft = {
  name: string;
  age: string;
  bio: string;
  city: string;
  photoUri: string;
  interests: InterestId[];
  gender: Gender;
};

export type PremiumPlan = {
  id: string;
  name: string;
  price: string;
  period: string;
  perks: string[];
  highlight: boolean;
};
