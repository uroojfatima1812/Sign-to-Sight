import api, { unwrap, unwrapList } from './api.js';

// params: { page, limit, sortBy, order, q }
export const listMyLectures = (params, signal) => api.get('/lectures', { params, signal }).then(unwrapList);
export const listSharedLectures = (params, signal) => api.get('/lectures/shared', { params, signal }).then(unwrapList);
export const createLecture = (payload) => api.post('/lectures', payload).then((r) => unwrap(r).lecture);
export const getLecture = (id, signal) => api.get(`/lectures/${id}`, { signal }).then(unwrap);
export const listLectureCaptions = (id, params, signal) => api.get(`/lectures/${id}/captions`, { params, signal }).then(unwrapList);
export const renameLecture = (id, payload) => api.patch(`/lectures/${id}`, payload).then((r) => unwrap(r).lecture);
export const shareLecture = (id, audience) => api.patch(`/lectures/${id}/share`, { audience }).then((r) => unwrap(r).lecture);
export const deleteLecture = (id) => api.delete(`/lectures/${id}`).then(unwrap);
// The whole transcript as a Blob (the server joins every caption, not just the visible page)
export const downloadTranscript = (id) => api.get(`/lectures/${id}/transcript`, { responseType: 'blob' }).then((r) => r.data);
// Key words and highlights of a lecture; numbers for the lecture's teacher
export const getLectureSummary = (id, signal) => api.get(`/lectures/${id}/summary`, { signal }).then(unwrap);
export const getLectureAnalytics = (id, signal) => api.get(`/lectures/${id}/analytics`, { signal }).then(unwrap);
