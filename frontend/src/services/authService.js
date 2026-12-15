import api, { unwrap } from './api.js';

export const fetchAuthConfig = () => api.get('/auth/config').then(unwrap);
export const loginRequest = (email, password) => api.post('/auth/login', { email, password }).then(unwrap);
export const registerRequest = (payload) => api.post('/auth/register', payload).then(unwrap);
export const googleLoginRequest = (credential, extra = {}) => api.post('/auth/google', { credential, ...extra }).then(unwrap);
export const fetchMe = () => api.get('/auth/me').then((r) => unwrap(r).user);
export const updateProfileRequest = (payload) => api.put('/auth/profile', payload).then((r) => unwrap(r).user);
export const changePasswordRequest = (currentPassword, newPassword) => api.put('/auth/password', { currentPassword, newPassword }).then(unwrap);
