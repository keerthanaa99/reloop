import { apiRequest } from './client.js';

export function loginRequest({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ email, password }),
  });
}

export function getMeRequest(signal) {
  return apiRequest('/auth/me', {
    method: 'GET',
    signal,
  });
}
