import { apiClient } from './client.js';

export function getHealthLive(options) {
  return apiClient.get('/health/live', options);
}

export function getHealthReady(options) {
  return apiClient.get('/health/ready', options);
}
