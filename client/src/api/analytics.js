import { apiRequest } from './client.js';

export function getAnalyticsSummary(signal) {
  return apiRequest('/analytics/summary', {
    method: 'GET',
    signal,
  });
}
