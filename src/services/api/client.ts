/**
 * Mock transport. Every service call goes through `mockRequest`, which fakes network
 * latency and error shapes. When the Laravel API exists, replace the body of this file
 * with a `fetch` wrapper (base URL + bearer token) and the screens keep working.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string = 'unknown',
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

/** Set to the Laravel base URL once the backend is available. */
export const API_BASE_URL = '';
