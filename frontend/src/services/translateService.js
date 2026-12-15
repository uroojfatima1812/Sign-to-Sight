import api, { unwrap } from './api.js';

export const translateText = (text, from, to) => api.post('/translate', { text, from, to }).then((r) => unwrap(r).translation);
