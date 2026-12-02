import { api } from './api';

export async function getAnalyticsOverviewRequest(days = 30) {
  const { data } = await api.get('/analytics/overview', { params: { days } });
  return data.data;
}

export async function getCategoryAnalyticsRequest() {
  const { data } = await api.get('/analytics/categories');
  return data.data;
}

export async function getResolutionTimeRequest(days = 30) {
  const { data } = await api.get('/analytics/resolution-time', { params: { days } });
  return data.data;
}

export async function listAuditLogsRequest(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== '' && val !== undefined && val !== null)
  );
  const { data } = await api.get('/audit-logs', { params: cleanParams });
  return {
    items: data.data,
    meta: data.meta,
  };
}
