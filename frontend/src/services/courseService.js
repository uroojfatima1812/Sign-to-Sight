import api, { unwrap, unwrapList } from './api.js';

// Teacher / admin: manage classes
export const listCourses = (params, signal) => api.get('/courses', { params, signal }).then(unwrapList);
export const createCourse = (payload) => api.post('/courses', payload).then((r) => unwrap(r).course);
export const renameCourse = (id, payload) => api.patch(`/courses/${id}`, payload).then((r) => unwrap(r).course);
export const newCourseCode = (id) => api.post(`/courses/${id}/code`).then((r) => unwrap(r).course);
export const deleteCourse = (id) => api.delete(`/courses/${id}`).then(unwrap);
export const listMembers = (id, params, signal) => api.get(`/courses/${id}/members`, { params, signal }).then(unwrapList);
// Student: join with a code, list and leave
export const joinCourse = (code) => api.post('/me/courses/join', { code }).then((r) => unwrap(r).course);
export const listJoinedCourses = (signal) => api.get('/me/courses', { signal }).then(unwrap);
export const leaveCourse = (id) => api.delete(`/me/courses/${id}`).then(unwrap);
