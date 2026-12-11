/**
 * LiveKit gateway.
 *
 * The app asks Laravel for a short-lived token (`POST /api/calls/token`) and then
 * joins the room with the native LiveKit SDK. No secret ever leaves the server.
 *
 * This module is only imported by call/live screens, which are themselves only
 * reachable in a development build; calling it in Expo Go throws a clear error.
 */

import { AudioSession, registerGlobals, VideoTrack as RNVideoTrack } from '@livekit/react-native';
import {
  Room,
  RoomEvent,
  Track,
  VideoPresets,
  type LocalParticipant,
  type RemoteParticipant,
  type Room as RoomInstance,
  type VideoTrack,
} from 'livekit-client';

import { apiRequest } from '@/services/api/client';
import { env } from '@/config/env';

export class NativeModuleUnavailableError extends Error {
  constructor(feature: string) {
    super(
      `${feature} needs a development build with the LiveKit native module. ` +
        'It does not work in Expo Go.',
    );
    this.name = 'NativeModuleUnavailableError';
  }
}

export type CallKind = 'audio' | 'video' | 'room';

export type CallSession = {
  roomName: string;
  token: string;
  url: string;
  kind: CallKind;
  identity?: string;
  expiresIn?: number;
};

export type CallState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export type CallSnapshot = {
  state: CallState;
  roomName: string | null;
  participants: number;
  remoteName: string | null;
  remoteVideoTrack: VideoTrack | null;
  localVideoTrack: VideoTrack | null;
  microphoneEnabled: boolean;
  cameraEnabled: boolean;
  startedAt: number | null;
};

type Listener = (snapshot: CallSnapshot) => void;

let globalsRegistered = false;
function ensureGlobals(): void {
  if (globalsRegistered) return;
  registerGlobals();
  globalsRegistered = true;
}

const listeners = new Set<Listener>();
let room: RoomInstance | null = null;
let session: CallSession | null = null;
let snapshot: CallSnapshot = {
  state: 'idle',
  roomName: null,
  participants: 0,
  remoteName: null,
  remoteVideoTrack: null,
  localVideoTrack: null,
  microphoneEnabled: true,
  cameraEnabled: false,
  startedAt: null,
};

function emit(): void {
  listeners.forEach((listener) => listener({ ...snapshot }));
}

function rebuildTracks(): void {
  if (!room) return;

  const remote = [...room.remoteParticipants.values()][0] ?? null;
  snapshot.remoteName = remote?.name ?? remote?.identity ?? null;
  snapshot.participants = room.numParticipants;

  const remotePub = remote?.getTrackPublication(Track.Source.Camera);
  snapshot.remoteVideoTrack = (remotePub?.track as VideoTrack | undefined) ?? null;

  const localPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
  snapshot.localVideoTrack = (localPub?.track as VideoTrack | undefined) ?? null;
}

async function startSession(kind: CallKind, roomName: string): Promise<CallSession> {
  ensureGlobals();

  const tokenPayload = await apiRequest<{
    token: string;
    url: string;
    roomName: string;
    identity?: string;
    kind?: string;
    expiresIn?: number;
  }>('/calls/token', {
    method: 'POST',
    body: { kind, roomName },
  });

  const url = tokenPayload.url || env.liveKitUrl;
  if (!url) {
    throw new Error('LiveKit URL is not configured. Set EXPO_PUBLIC_LIVEKIT_URL or LIVEKIT_URL.');
  }

  await AudioSession.startAudioSession();

  const nextRoom = new Room({
    adaptiveStream: true,
    dynacast: true,
  });

  room = nextRoom;
  session = {
    kind,
    roomName: tokenPayload.roomName || roomName,
    token: tokenPayload.token,
    url,
    identity: tokenPayload.identity,
    expiresIn: tokenPayload.expiresIn,
  };

  snapshot = {
    state: 'connecting',
    roomName: session.roomName,
    participants: 0,
    remoteName: null,
    remoteVideoTrack: null,
    localVideoTrack: null,
    microphoneEnabled: kind !== 'room',
    cameraEnabled: kind === 'video',
    startedAt: null,
  };
  emit();

  nextRoom
    .on(RoomEvent.ConnectionStateChanged, (state) => {
      if (state === 'connected') {
        snapshot.state = 'connected';
        snapshot.startedAt = snapshot.startedAt ?? Date.now();
      } else if (state === 'reconnecting') {
        snapshot.state = 'reconnecting';
      } else if (state === 'disconnected') {
        snapshot.state = 'disconnected';
      }
      emit();
    })
    .on(RoomEvent.ParticipantConnected, () => {
      rebuildTracks();
      emit();
    })
    .on(RoomEvent.ParticipantDisconnected, () => {
      rebuildTracks();
      emit();
    })
    .on(RoomEvent.TrackSubscribed, () => {
      rebuildTracks();
      emit();
    })
    .on(RoomEvent.TrackUnsubscribed, () => {
      rebuildTracks();
      emit();
    })
    .on(RoomEvent.LocalTrackPublished, () => {
      rebuildTracks();
      emit();
    })
    .on(RoomEvent.LocalTrackUnpublished, () => {
      rebuildTracks();
      emit();
    })
    .on(RoomEvent.Disconnected, () => {
      snapshot.state = 'disconnected';
      emit();
    });

  await nextRoom.connect(url, tokenPayload.token);

  if (kind !== 'room') {
    await nextRoom.localParticipant.setMicrophoneEnabled(snapshot.microphoneEnabled);
  }
  if (kind === 'video') {
    await nextRoom.localParticipant.setCameraEnabled(true);
  }

  snapshot.state = 'connected';
  snapshot.startedAt = Date.now();
  rebuildTracks();
  emit();

  return session;
}

export const livekitGateway = {
  connect: async (kind: CallKind, roomName: string): Promise<CallSession> => {
    await livekitGateway.disconnect();
    return startSession(kind, roomName);
  },
  disconnect: async (): Promise<void> => {
    if (room) {
      try {
        await room.disconnect();
      } catch {
        // ignore
      }
      room = null;
    }
    session = null;
    try {
      await AudioSession.stopAudioSession();
    } catch {
      // ignore
    }
    snapshot = {
      state: 'disconnected',
      roomName: null,
      participants: 0,
      remoteName: null,
      remoteVideoTrack: null,
      localVideoTrack: null,
      microphoneEnabled: true,
      cameraEnabled: false,
      startedAt: null,
    };
    emit();
  },
  setMicrophoneEnabled: async (enabled: boolean): Promise<void> => {
    if (!room) throw new Error('Not connected');
    await room.localParticipant.setMicrophoneEnabled(enabled);
    snapshot.microphoneEnabled = enabled;
    emit();
  },
  setCameraEnabled: async (enabled: boolean): Promise<void> => {
    if (!room) throw new Error('Not connected');
    await room.localParticipant.setCameraEnabled(enabled);
    snapshot.cameraEnabled = enabled;
    rebuildTracks();
    emit();
  },
  registerIncomingCallHandler: (_handler: (session: CallSession) => void): void => {
    // Incoming calls are surfaced through the polling CallProvider instead.
  },
  subscribe: (listener: Listener): (() => void) => {
    listeners.add(listener);
    listener({ ...snapshot });
    return () => listeners.delete(listener);
  },
  getRoom: (): RoomInstance | null => room,
  getSession: (): CallSession | null => session,
  getSnapshot: (): CallSnapshot => ({ ...snapshot }),
  isNativeCallingAvailable: true,
};

export const isNativeCallingAvailable = true;

// Re-export for screens that render remote video without importing the SDK directly.
export { RNVideoTrack as LiveKitVideoTrack };
export type { VideoTrack };
