/**
 * PART B boundary — LiveKit.
 *
 * Nothing here is implemented yet. Screens call this module through
 * `src/features/live/*` so that adding the native SDK later is a single-file change.
 * No LiveKit secret may ever live in the app: the Laravel backend mints short-lived
 * tokens (`POST /api/calls/token`).
 */

export class NativeModuleUnavailableError extends Error {
  constructor(feature: string) {
    super(
      `${feature} needs a development build with the LiveKit native module (PART B). ` +
        'It does not work in Expo Go.',
    );
    this.name = 'NativeModuleUnavailableError';
  }
}

export type CallKind = 'audio' | 'video' | 'room';

export type CallSession = {
  roomName: string;
  token: string;
  kind: CallKind;
};

export type CallGateway = {
  /** Ask Laravel for a token, then connect the native room. */
  connect: (kind: CallKind, roomName: string) => Promise<CallSession>;
  disconnect: () => Promise<void>;
  setMicrophoneEnabled: (enabled: boolean) => Promise<void>;
  setCameraEnabled: (enabled: boolean) => Promise<void>;
  /** Registers CallKit / Android ConnectionService for incoming calls. */
  registerIncomingCallHandler: (handler: (session: CallSession) => void) => void;
};

export const livekitGateway: CallGateway = {
  connect: async (kind) => {
    throw new NativeModuleUnavailableError(kind === 'video' ? 'Video calling' : 'Audio calling');
  },
  disconnect: async () => undefined,
  setMicrophoneEnabled: async () => {
    throw new NativeModuleUnavailableError('Microphone control');
  },
  setCameraEnabled: async () => {
    throw new NativeModuleUnavailableError('Camera control');
  },
  registerIncomingCallHandler: () => {
    // No-op until PART B. See docs/NATIVE_MODULES.md.
  },
};

export const isNativeCallingAvailable = false;
