import axiosInstance from './axiosInstance';

// L'API renvoie { success, data: [...] } : on retourne directement le tableau
export const getAlerts = (status) => axiosInstance.get('/alerts', { params: status ? { status } : {} }).then(r => (Array.isArray(r.data) ? r.data : (r.data && Array.isArray(r.data.data) ? r.data.data : [])));
export const getUnreadAlertCount = () => axiosInstance.get('/alerts/unread-count').then(r => Number(r.data && r.data.data) || 0);
export const markAlertsRead = (ids) => axiosInstance.post('/alerts/read', Array.isArray(ids) ? { ids } : { all: true }).then(r => r.data);
export const createAlert = (data) => axiosInstance.post('/alerts', data).then(r => r.data);
export const updateAlert = (id, data) => axiosInstance.patch(`/alerts/${id}`, data).then(r => r.data);
export const removeAlert = (id) => axiosInstance.post(`/alerts/${id}/delete`).then(r => r.data);