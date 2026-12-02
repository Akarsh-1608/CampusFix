import { api } from './api';

export async function listUsersRequest(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== '' && val !== undefined && val !== null)
  );
  const { data } = await api.get('/users', { params: cleanParams });
  return {
    items: data.data,
    meta: data.meta,
  };
}

export async function updateUserRoleRequest(id, payload) {
  const { data } = await api.patch(`/users/${id}/role`, payload);
  return data.data;
}

export async function getStaffWorkloadRequest() {
  const { data } = await api.get('/users/staff-workload');
  return data.data;
}
