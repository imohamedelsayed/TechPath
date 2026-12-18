import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from '../api/client.js';

describe('API client (native fetch wrapper)', () => {
  it('prefixes /api/v1 and parses JSON responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const client = createApiClient({ baseUrl: '/api/v1', fetchImpl: fetchMock });
    const data = await client.get('/health/live', { query: { check: 'basic', empty: undefined } });

    expect(data).toEqual({ status: 'ok' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/health/live?check=basic',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
      }),
    );
  });

  it('maps standard backend JSON error envelopes to ApiError', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: 'Database is not ready',
            details: { database: 'down' },
            requestId: 'req-123',
          },
        }),
        {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    const client = createApiClient({ baseUrl: '/api/v1', fetchImpl: fetchMock });

    await expect(client.get('/health/ready')).rejects.toMatchObject({
      name: 'ApiError',
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Database is not ready',
      details: { database: 'down' },
      requestId: 'req-123',
      isNetworkError: false,
      isTimeout: false,
    });
  });

  it('wraps network failures into ApiError with isNetworkError=true', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const client = createApiClient({ baseUrl: '/api/v1', fetchImpl: fetchMock });

    await expect(client.get('/health/live')).rejects.toSatisfy(
      (err) => err instanceof ApiError && err.isNetworkError === true && err.code === 'NETWORK_ERROR',
    );
  });

  it('aborts and throws timeout ApiError when timeoutMs elapses', async () => {
    const fetchMock = vi.fn().mockImplementation(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            const abortErr = new Error('The operation was aborted.');
            abortErr.name = 'AbortError';
            reject(abortErr);
          });
        }),
    );

    const client = createApiClient({
      baseUrl: '/api/v1',
      fetchImpl: fetchMock,
      timeoutMs: 25,
    });

    await expect(client.get('/health/ready')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'REQUEST_TIMEOUT',
      isTimeout: true,
      isNetworkError: false,
    });
  });
});
