import api, { unwrap } from './api.js';

export const fetchSignDictionary = () => api.get('/signs').then(unwrap);
export const reportMissingWords = (words) => api.post('/signs/missing', { words }).then(unwrap);
