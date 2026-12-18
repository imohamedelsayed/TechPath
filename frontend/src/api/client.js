const DEFAULT_BASE_URL = '/api/v1';
const DEFAULT_TIMEOUT_MS = 10000;

export class ApiError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status ?? 0;
    this.code = options.code ?? 'UNKNOWN_ERROR';
    this.details = options.details ?? null;
    this.requestId = options.requestId ?? null;
    this.isNetworkError = Boolean(options.isNetworkError);
    this.isTimeout = Boolean(options.isTimeout);
  }
}

function normalizeBaseUrl(baseUrl) {
  return baseUrl.replace(/\/+$/, '');
}

function buildUrl(baseUrl, path, query) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const fullPath = `${normalizeBaseUrl(baseUrl)}${normalizedPath}`;

  if (!query || Object.keys(query).length === 0) {
    return fullPath;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }

  const queryString = params.toString();
  return queryString ? `${fullPath}?${queryString}` : fullPath;
}

async function parseResponseBody(response) {
  if (response.status === 204 || response.status === 205) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  try {
    const text = await response.text();
    return text || null;
  } catch {
    return null;
  }
}

function extractErrorFields(payload, status) {
  if (payload && typeof payload === 'object' && payload.error && typeof payload.error === 'object') {
    return {
      code: payload.error.code || `HTTP_${status}`,
      message: payload.error.message || `Request failed with status ${status}`,
      details: payload.error.details ?? null,
      requestId: payload.error.requestId ?? null,
    };
  }

  if (payload && typeof payload === 'object' && typeof payload.message === 'string') {
    return {
      code: payload.code || `HTTP_${status}`,
      message: payload.message,
      details: payload.details ?? null,
      requestId: payload.requestId ?? null,
    };
  }

  return {
    code: `HTTP_${status}`,
    message: `Request failed with status ${status}`,
    details: null,
    requestId: null,
  };
}

export function createApiClient(config = {}) {
  const baseUrl = config.baseUrl ?? import.meta.env.VITE_API_BASE_URL ?? DEFAULT_BASE_URL;
  const defaultTimeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  async function request(path, options = {}) {
    const fetchImpl = config.fetchImpl ?? globalThis.fetch;

    if (typeof fetchImpl !== 'function') {
      throw new ApiError('Fetch API is not available in this environment.', {
        code: 'FETCH_UNAVAILABLE',
        isNetworkError: true,
      });
    }

    const {
      method = 'GET',
      query,
      body,
      headers: customHeaders = {},
      timeoutMs = defaultTimeoutMs,
      signal: externalSignal,
      credentials = 'include',
    } = options;

    const url = buildUrl(baseUrl, path, query);
    const headers = new Headers(customHeaders);
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('techpath-token') : null;
    if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);

    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }

    let requestBody = body;
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    if (body !== undefined && body !== null && !isFormData && typeof body !== 'string') {
      requestBody = JSON.stringify(body);
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
    }

    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const timeoutId =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, timeoutMs)
        : null;

    try {
      const response = await fetchImpl(url, {
        method,
        headers,
        body: requestBody,
        credentials,
        signal: controller.signal,
      });

      const payload = await parseResponseBody(response);

      if (!response.ok) {
        const errInfo = extractErrorFields(payload, response.status);
        throw new ApiError(errInfo.message, {
          status: response.status,
          code: errInfo.code,
          details: errInfo.details,
          requestId: errInfo.requestId || response.headers.get('x-request-id') || null,
        });
      }

      return payload;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      if (error && error.name === 'AbortError') {
        if (timedOut) {
          throw new ApiError(`Request timed out after ${timeoutMs} ms.`, {
            code: 'REQUEST_TIMEOUT',
            isTimeout: true,
          });
        }

        throw new ApiError('Request was aborted.', {
          code: 'REQUEST_ABORTED',
        });
      }

      throw new ApiError(
        error?.message ? `Network error: ${error.message}` : 'Unable to reach the server.',
        {
          code: 'NETWORK_ERROR',
          isNetworkError: true,
        },
      );
    } finally {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  return {
    request,
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
  };
}

export const apiClient = createApiClient();
