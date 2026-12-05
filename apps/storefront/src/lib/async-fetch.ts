export const DEFAULT_ASYNC_TIMEOUT_MS = 15000;

export class AsyncRequestError extends Error {
  readonly status?: number;
  readonly retryable: boolean;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    options: { status?: number; retryable?: boolean; isTimeout?: boolean } = {}
  ) {
    super(message);
    this.name = 'AsyncRequestError';
    this.status = options.status;
    this.isTimeout = Boolean(options.isTimeout);
    this.retryable =
      options.retryable ?? isRetryableHttpStatus(options.status);
  }
}

/**
 * Classifies HTTP status codes for client-side retry UX:
 * 408 (Timeout), 429 (Rate limit), 5xx, and network errors are retryable;
 * 400/401/403/404/422 indicate non-retryable client or resource failures.
 */
export function isRetryableHttpStatus(status?: number): boolean {
  if (status === undefined || status === null) return true;
  return status === 408 || status === 429 || status >= 500;
}

/**
 * Wraps fetch with a deterministic AbortController timeout so UI spinners
 * always transition to a recoverable error state when requests stall.
 */
export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const { timeoutMs = DEFAULT_ASYNC_TIMEOUT_MS, signal: externalSignal, ...fetchInit } = init;
  const controller = new AbortController();
  let didTimeout = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timeoutId = setTimeout(() => {
    didTimeout = true;
    controller.abort(new Error('Request timed out'));
  }, timeoutMs);

  try {
    return await fetch(input, { ...fetchInit, signal: controller.signal });
  } catch (err: any) {
    if (didTimeout) {
      throw new AsyncRequestError(
        'Request timed out. Please check your connection and try again.',
        { status: 408, retryable: true, isTimeout: true }
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
