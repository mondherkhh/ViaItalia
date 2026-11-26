
import axiosInstance from './axiosInstance';

export const getVisa = (dossierId) => axiosInstance.get(`/visa/dossier/${dossierId}`).then(r => r.data.data);
export const updateVisa = (dossierId, payload) => axiosInstance.put(`/visa/dossier/${dossierId}`, payload).then(r => r.data.data);