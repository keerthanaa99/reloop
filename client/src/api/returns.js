import { apiRequest } from './client.js';

export function listReturns(params = {}, signal) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  }
  const query = searchParams.toString();
  return apiRequest(`/returns${query ? `?${query}` : ''}`, {
    method: 'GET',
    signal,
  });
}

export function getReturn(id, signal) {
  return apiRequest(`/returns/${id}`, {
    method: 'GET',
    signal,
  });
}

export function createReturn(payload) {
  return apiRequest('/returns', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateReturn(id, payload) {
  return apiRequest(`/returns/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function assessReturn(id, payload) {
  return apiRequest(`/returns/${id}/assessment`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function decideReturn(id, payload) {
  return apiRequest(`/returns/${id}/decision`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function transitionReturn(id, payload) {
  return apiRequest(`/returns/${id}/transitions`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
