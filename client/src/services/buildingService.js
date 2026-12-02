import { api } from './api';

export async function listBuildingsRequest(params = {}) {
  const { data } = await api.get('/buildings', { params });
  return data.data;
}

export async function createBuildingRequest(payload) {
  const { data } = await api.post('/buildings', payload);
  return data.data;
}

export async function updateBuildingRequest(id, payload) {
  const { data } = await api.patch(`/buildings/${id}`, payload);
  return data.data;
}
