import { MOCK_OTP } from '@/constants/interests';
import {
  ApiError,
  apiRequest,
  isApiEnabled,
  mockRequest,
  setApiToken,
} from '@/services/api/client';
import type { AuthSession, User } from '@/types';

/**
 * Phone + OTP authentication.
 *
 * With `EXPO_PUBLIC_API_BASE_URL` set, codes are issued and verified by Laravel
 * (`/api/auth/otp/*`) against the WhatsApp sender configured in the backend. Without
 * it, the old mock flow stays active: `123456` is accepted and the UI shows a badge.
 */

const normalisePhone = (phone: string): string => phone.replace(/\D/g, '');

export const isValidPhone = (phone: string): boolean => normalisePhone(phone).length === 10;

export type OtpChallenge = {
  requestId: string;
  expiresIn: number;
  isMock: boolean;
  /** Present only in local/testing backend environments so the code is testable. */
  debugCode?: string;
};

type ApiSession = {
  token?: string;
  userId: string;
  phone?: string;
  profileComplete: boolean;
  user?: User;
};

export async function sendOtp(phone: string): Promise<OtpChallenge> {
  const normalised = normalisePhone(phone);

  if (!isValidPhone(normalised)) {
    throw new ApiError('Enter a valid 10-digit mobile number.', 'invalid_phone');
  }

  if (!isApiEnabled) {
    return mockRequest(() => ({
      requestId: `mock-${Date.now()}`,
      expiresIn: 60,
      isMock: true,
    }));
  }

  const response = await apiRequest<{
    requestId: string;
    expiresIn: number;
    isMock: boolean;
    code?: string;
  }>('/auth/otp/send', {
    method: 'POST',
    body: { phone: normalised },
  });

  return {
    requestId: response.requestId,
    expiresIn: response.expiresIn,
    isMock: response.isMock,
    debugCode: response.code,
  };
}

export async function verifyOtp(phone: string, code: string): Promise<AuthSession> {
  if (!isApiEnabled) {
    if (code !== MOCK_OTP) {
      throw new ApiError('That code does not match. Use 123456 in mock mode.', 'invalid_otp');
    }

    return mockRequest(() => ({
      phone: normalisePhone(phone),
      userId: 'me',
      profileComplete: false,
    }));
  }

  const session = await apiRequest<ApiSession>('/auth/otp/verify', {
    method: 'POST',
    body: { phone: normalisePhone(phone), code },
  });

  await setApiToken(session.token ?? null);

  return {
    phone: session.phone ?? normalisePhone(phone),
    userId: session.userId,
    profileComplete: session.profileComplete,
    token: session.token,
    user: session.user,
  };
}

/** Test shortcut used by the Skip buttons. Uses the seeded demo account on the API. */
export async function demoSignIn(): Promise<AuthSession> {
  if (!isApiEnabled) {
    return {
      phone: '9876543210',
      userId: 'me',
      profileComplete: true,
    };
  }

  const session = await apiRequest<ApiSession>('/auth/demo', { method: 'POST' });
  await setApiToken(session.token ?? null);

  return {
    phone: session.phone ?? '9876543210',
    userId: session.userId,
    profileComplete: true,
    token: session.token,
    user: session.user,
  };
}

/** Restores a stored bearer token into a session; used once on app launch. */
export async function restoreSession(): Promise<AuthSession | null> {
  if (!isApiEnabled) return null;

  const { hydrateApiToken } = await import('@/services/api/client');
  const stored = await hydrateApiToken();

  if (!stored) return null;

  try {
    const profile = await apiRequest<User & { phone?: string }>('/me');

    return {
      phone: profile.phone ?? '',
      userId: profile.id,
      profileComplete: Boolean(profile.name && profile.age),
      user: profile,
    };
  } catch {
    // Keep the token on network errors so the next launch can retry; apiRequest already
    // clears it when the server answers 401.
    return null;
  }
}

export async function signOut(): Promise<void> {
  if (!isApiEnabled) {
    await mockRequest(() => undefined, 150);
    return;
  }

  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch {
    // Already signed out on the server; clearing locally is enough.
  } finally {
    await setApiToken(null);
  }
}
