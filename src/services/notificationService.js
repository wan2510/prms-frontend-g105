import axiosClient from './axiosClient';

// FT-22 — Thông báo in-app. BE: /api/notifications
// limit: BE mặc định 50, trần 200. Không truyền thì để BE tự quyết.
export const getNotifications   = (limit) =>
  axiosClient.get('/notifications', { params: limit ? { limit } : undefined });
export const getUnreadCount     = () => axiosClient.get('/notifications/unread-count'); // { count }
export const markNotifRead      = (id) => axiosClient.patch(`/notifications/${id}/read`);
export const markAllNotifRead   = () => axiosClient.patch('/notifications/read-all');
