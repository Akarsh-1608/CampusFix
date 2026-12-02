import { api } from './api';

export async function listComplaintsRequest(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, val]) => val !== '' && val !== undefined && val !== null)
  );
  const { data } = await api.get('/complaints', { params: cleanParams });
  return {
    items: data.data,
    meta: data.meta,
  };
}

export async function getComplaintDetailsRequest(id) {
  const { data } = await api.get(`/complaints/${id}`);
  return data.data;
}

export async function createComplaintRequest(payload) {
  const { data } = await api.post('/complaints', payload);
  return data.data;
}

export async function updateComplaintRequest(id, payload) {
  const { data } = await api.patch(`/complaints/${id}`, payload);
  return data.data;
}

export async function assignComplaintRequest(id, payload) {
  const { data } = await api.post(`/complaints/${id}/assign`, payload);
  return data.data;
}

export async function respondAssignmentRequest(id, payload) {
  const { data } = await api.post(`/complaints/${id}/assignment-response`, payload);
  return data.data;
}

export async function transitionStatusRequest(id, payload) {
  const { data } = await api.post(`/complaints/${id}/status`, payload);
  return data.data;
}

export async function reopenComplaintRequest(id, payload) {
  const { data } = await api.post(`/complaints/${id}/reopen`, payload);
  return data.data;
}

export async function addCommentRequest(id, payload) {
  const { data } = await api.post(`/complaints/${id}/comments`, payload);
  return data.data;
}

export async function uploadAttachmentsRequest(id, files, attachmentType = 'issue') {
  const formData = new FormData();
  formData.append('attachmentType', attachmentType);
  for (const file of files) {
    formData.append('files', file);
  }
  const { data } = await api.post(`/complaints/${id}/attachments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}

export async function fetchAttachmentBlobUrl(complaintId, attachmentId) {
  const response = await api.get(
    `/complaints/${complaintId}/attachments/${attachmentId}/file`,
    { responseType: 'blob' }
  );
  return URL.createObjectURL(response.data);
}
