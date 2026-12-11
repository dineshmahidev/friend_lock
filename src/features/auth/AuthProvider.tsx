import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { verifyOtp } from '@/services/auth/authService';
import { updateProfile } from '@/services/users/userService';
import type { AuthSession, ProfileDraft } from '@/types';

type AuthContextValue = {
  session: AuthSession | null;
  hasOnboarded: boolean;
  isPremium: boolean;
  /** Mock only: no token is stored, so a reload restarts the flow. */
  signIn: (phone: string, code: string) => Promise<void>;
  /** Test shortcut: enters the app with the demo profile, no OTP and no profile setup. */
  signInDemo: () => void;
  completeProfile: (draft: ProfileDraft) => Promise<void>;
  signOutUser: () => Promise<void>;
  completeOnboarding: () => void;
  setPremium: (value: boolean) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  const signIn = useCallback(async (phone: string, code: string) => {
    const nextSession = await verifyOtp(phone, code);
    setSession(nextSession);
  }, []);

  const signInDemo = useCallback(() => {
    setHasOnboarded(true);
    setSession({ phone: '9876543210', userId: 'me', profileComplete: true });
  }, []);

  const completeProfile = useCallback(
    async (draft: ProfileDraft) => {
      await updateProfile(draft);
      setSession((current) => ({
        phone: current?.phone ?? '',
        userId: 'me',
        profileComplete: true,
      }));
    },
    [],
  );

  const signOutUser = useCallback(async () => {
    setSession(null);
  }, []);

  const completeOnboarding = useCallback(() => setHasOnboarded(true), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      hasOnboarded,
      isPremium,
      signIn,
      signInDemo,
      completeProfile,
      signOutUser,
      completeOnboarding,
      setPremium: setIsPremium,
    }),
    [
      session,
      hasOnboarded,
      isPremium,
      signIn,
      signInDemo,
      completeProfile,
      signOutUser,
      completeOnboarding,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
