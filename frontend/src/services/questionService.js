import api, { unwrap, unwrapList } from './api.js';

// Student
export const askQuestion = ({ lecture, caption, text }) => api.post('/me/questions', { lecture, caption: caption || undefined, text }).then((r) => unwrap(r).question);
export const listMyQuestions = (params, signal) => api.get('/me/questions', { params, signal }).then(unwrapList);
export const deleteMyQuestion = (id) => api.delete(`/me/questions/${id}`).then(unwrap);
// Teacher / admin inbox
export const listInbox = (params, signal) => api.get('/questions', { params, signal }).then(unwrapList);
export const answerQuestion = (id, answer) => api.patch(`/questions/${id}/answer`, { answer }).then((r) => unwrap(r).question);
