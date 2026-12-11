import { walletBalance } from '@/data/mock';
import { apiRequest, isApiEnabled, mockRequest } from '@/services/api/client';

export type WalletTransaction = {
  id: string;
  amount: number;
  type: 'credit' | 'debit';
  description: string;
  createdAt: string | null;
};

export type Wallet = {
  balance: number;
  isPremium: boolean;
  transactions: WalletTransaction[];
};

export async function getWallet(): Promise<Wallet> {
  if (isApiEnabled) {
    return apiRequest<Wallet>('/wallet');
  }

  return mockRequest(() => ({ balance: walletBalance, isPremium: false, transactions: [] }), 220);
}

/**
 * Credits coins. Reference is the store order id; the backend refuses duplicates.
 * Google Play purchase verification must happen server-side before this credits coins —
 * see `docs/KEYS.md`.
 */
export async function topUpWallet(coins: number, reference?: string): Promise<number> {
  if (isApiEnabled) {
    const response = await apiRequest<{ balance: number }>('/wallet/topup', {
      method: 'POST',
      body: { coins, reference },
    });
    return response.balance;
  }

  return mockRequest(() => walletBalance + coins, 400);
}
