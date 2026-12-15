import api, { unwrap, unwrapList } from './api.js';

export const listMyFeedback = (params, signal) => api.get('/feedback/mine', { params, signal }).then(unwrapList);
export const sendFeedback = (payload) => api.post('/feedback', payload).then(unwrap);
