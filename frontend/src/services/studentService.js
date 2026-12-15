import api, { unwrap } from './api.js';

// Numbers and shortcuts for the student home page
export const getSummary = (signal) => api.get('/me/summary', { signal }).then(unwrap);
