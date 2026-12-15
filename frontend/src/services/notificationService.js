import api, { unwrap, unwrapList } from './api.js';

export const listNotifications = (params, signal) => api.get('/me/notifications', { params, signal }).then(unwrapList);
export const getUnreadCount = (signal) => api.get('/me/notifications/unread', { signal }).then((r) => unwrap(r).unread);
export const markNotificationRead = (id) => api.patch(`/me/notifications/${id}/read`).then(unwrap);
export const markAllNotificationsRead = () => api.post('/me/notifications/read-all').then(unwrap);
