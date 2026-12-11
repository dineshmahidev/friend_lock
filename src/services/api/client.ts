import * as SecureStore from 'expo-secure-store';

import { env } from '@/config/env';

/**
 * Transport layer.
 *
 * When `EXPO_PUBLIC_API_BASE_URL` is set every service talks to the Laravel API in
 * `backend/`. Without it, services fall back to `mockRequest` + `src/data/mock.ts`
 * so the app still runs offline. The bearer token is kept in SecureStore.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string = 'unknown',
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const DEFAULT_LATENCY = 380;

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** Deep copy so screens can never mutate the mock source of truth by accident. */
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export async function mockRequest<T>(
  resolve: () => T | Promise<T>,
  latency = DEFAULT_LATENCY,
): Promise<T> {
  await sleep(latency);
  try {
    return clone(await resolve());
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('Something went wrong. Please try again.');
  }
}

export const API_BASE_URL = (env.apiBaseUrl ?? '').replace(/\/$/, '');
export const isApiEnabled = API_BASE_URL.length > 0;

const TOKEN_KEY = 'friendlock.api_token';

let token: string | null = null;
let hydrated = false;

export async function hydrateApiToken(): Promise<string | null> {
  if (hydrated) return token;

  try {
    token = await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    token = null;
  }

  hydrated = true;
  return token;
}

export async function setApiToken(next: string | null): Promise<void> {
  token = next;
  hydrated = true;

  try {
    if (next) await SecureStore.setItemAsync(TOKEN_KEY, next);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // SecureStore is unavailable (e.g. web); the in-memory token still works this session.
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: Record<string, unknown>;
  form?: FormData;
  query?: Record<string, string | number | boolean | undefined | null>;
};

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  if (!query) return url;

  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    params.append(key, String(value));
  });

  const suffix = params.toString();

  return suffix ? `${url}?${suffix}` : url;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!isApiEnabled) {
    throw new ApiError('No API base URL configured.', 'no_api');
  }

  const authToken = await hydrateApiToken();
  const headers: Record<string, string> = { Accept: 'application/json' };

  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let body: BodyInit | undefined;

  if (options.form) {
    body = options.form;
  } else if (options.body) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  let response: Response;

  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body,
    });
  } catch {
    throw new ApiError(
      `Cannot reach the API at ${API_BASE_URL}. Check that the server is running and the phone is on the same network.`,
      'network',
    );
  }

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    if (response.status === 401) await setApiToken(null);

    const record = (payload ?? {}) as { message?: string; errors?: Record<string, string[]> };
    const firstError = record.errors ? Object.values(record.errors)[0]?.[0] : undefined;

    throw new ApiError(
      firstError ?? record.message ?? `Request failed with status ${response.status}.`,
      response.status === 401 ? 'unauthorized' : 'request_failed',
      response.status,
    );
  }

  return payload as T;
}
