import { useSyncExternalStore } from 'react';

const TOKEN_KEY = 'techpath-token';
const AUTH_EVENT = 'techpath-auth-change';

export function getToken() {
  return globalThis.localStorage?.getItem(TOKEN_KEY) || null;
}

function notify() {
  globalThis.dispatchEvent?.(new Event(AUTH_EVENT));
}

export function setToken(token) {
  globalThis.localStorage?.setItem(TOKEN_KEY, token);
  notify();
}

export function clearToken() {
  globalThis.localStorage?.removeItem(TOKEN_KEY);
  notify();
}

function subscribe(callback) {
  globalThis.addEventListener?.(AUTH_EVENT, callback);
  globalThis.addEventListener?.('storage', callback);
  return () => {
    globalThis.removeEventListener?.(AUTH_EVENT, callback);
    globalThis.removeEventListener?.('storage', callback);
  };
}

export function useAuthToken() {
  return useSyncExternalStore(subscribe, getToken, () => null);
}
