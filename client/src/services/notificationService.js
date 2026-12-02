import { api } from './api';

export async function listNotificationsRequest(params = {}) {
  const { data } = await api.get('/notifications', { params });
  return {
    items: data.data,
    meta: data.meta,
  };
}

export async function markNotificationReadRequest(id) {
  const { data } = await api.patch(`/notifications/${id}/read`);
  return data.data;
}

export async function markAllNotificationsReadRequest() {
  const { data } = await api.patch('/notifications/read-all');
  return data.data;
}
