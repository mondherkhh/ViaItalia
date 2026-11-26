
import axiosInstance from './axiosInstance';

// Réunions et échéances que l'agence a liées à l'étudiant connecté (créées dans le calendrier admin)
export const getMyCalendarEvents = async () => {
  const res = await axiosInstance.get('/student/calendar');
  const payload = res.data;
  return Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
};