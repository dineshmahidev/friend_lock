import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { demoSignIn, restoreSession, signOut, verifyOtp } from '@/services/auth/authService';
import { updateProfile } from '@/services/users/userService';
import type { AuthSession, ProfileDraft } from '@/types';

type AuthContextValue = {
  session: AuthSession | null;
  hasOnboarded: boolean;
  isPremium: boolean;
  /** True while a stored token is being checked on launch. */
  restoring: boolean;
  signIn: (phone: string, code: string) => Promise<void>;
  /** Test shortcut: enters the app with the seeded demo profile, no OTP. */
  signInDemo: () => Promise<void>;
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
  const [restoring, setRestoring] = useState(true);

  useEffect(() => {
    let active = true;

    restoreSession()
      .then((restored) => {
        if (!active) return;
        if (restored) {
          setSession(restored);
          setHasOnboarded(true);
          setIsPremium(false);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setRestoring(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (phone: string, code: string) => {
    const nextSession = await verifyOtp(phone, code);
    setSession(nextSession);
    setHasOnboarded(true);
  }, []);

  const signInDemo = useCallback(async () => {
    const demoSession = await demoSignIn();
    setHasOnboarded(true);
    setSession(demoSession);
  }, []);

  const completeProfile = useCallback(async (draft: ProfileDraft) => {
    const profile = await updateProfile(draft);
    setSession((current) => ({
      phone: current?.phone ?? '',
      userId: current?.userId ?? profile.id,
      profileComplete: true,
      token: current?.token,
      user: profile,
    }));
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut();
    setSession(null);
    setIsPremium(false);
  }, []);

  const completeOnboarding = useCallback(() => setHasOnboarded(true), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      hasOnboarded,
      isPremium,
      restoring,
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
      restoring,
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
