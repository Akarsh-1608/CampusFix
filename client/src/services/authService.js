import { api } from './api';

export async function registerRequest(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data.data;
}

export async function loginRequest(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data.data;
}

export async function refreshRequest() {
  const { data } = await api.post('/auth/refresh', {});
  return data.data;
}

export async function logoutRequest() {
  const { data } = await api.post('/auth/logout', {});
  return data;
}

export async function getMeRequest() {
  const { data } = await api.get('/users/me');
  return data.data;
}

export async function updateMeRequest(payload) {
  const { data } = await api.patch('/users/me', payload);
  return data.data;
}

export async function getDashboardSummaryRequest() {
  const { data } = await api.get('/users/dashboard-summary');
  return data.data;
}
