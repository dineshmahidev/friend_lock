import { MOCK_OTP } from '@/constants/interests';
import { ApiError, mockRequest } from '@/services/api/client';
import type { AuthSession } from '@/types';

/**
 * MOCK authentication. No SMS is sent and no token is issued.
 * The only accepted code is `123456` and the UI shows a MOCK badge so nobody mistakes
 * this for real verification. Replace with `POST /api/auth/otp/*` (see docs/BACKEND_API.md).
 */

const normalisePhone = (phone: string): string => phone.replace(/\D/g, '');

export const isValidPhone = (phone: string): boolean => normalisePhone(phone).length === 10;

export type OtpChallenge = {
  requestId: string;
  expiresIn: number;
  isMock: true;
};

export async function sendOtp(phone: string): Promise<OtpChallenge> {
  if (!isValidPhone(phone)) {
    throw new ApiError('Enter a valid 10-digit mobile number.', 'invalid_phone');
  }
  return mockRequest(() => ({
    requestId: `mock-${Date.now()}`,
    expiresIn: 60,
    isMock: true as const,
  }));
}

export async function verifyOtp(phone: string, code: string): Promise<AuthSession> {
  if (code !== MOCK_OTP) {
    throw new ApiError('That code does not match. Use 123456 in mock mode.', 'invalid_otp');
  }
  return mockRequest(() => ({
    phone: normalisePhone(phone),
    userId: 'me',
    // New numbers always land on profile setup; mock users can skip with the hint below.
    profileComplete: false,
  }));
}

export async function signOut(): Promise<void> {
  await mockRequest(() => undefined, 150);
}
