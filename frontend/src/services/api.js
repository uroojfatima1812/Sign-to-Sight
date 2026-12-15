// The single place that knows where the backend lives (manual section 3.1).
// VITE_API_BASE_URL examples: "/api" (same server or Vite proxy), "https://api.example.com/api" (separate server)
import axios from 'axios';
import { STORAGE_KEYS, safeStorage } from '../constants/storageKeys.js';
import { getLang } from '../utils/i18n.js';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
export const api = axios.create({ baseURL: API_BASE_URL, timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = safeStorage.get(STORAGE_KEYS.token);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['X-Lang'] = getLang(); // the server answers in the language on screen
  return config;
});

// When a saved login stops being valid (expired, password changed elsewhere, account removed)
// AuthContext registers a handler here that logs out and sends the person to the login page.
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (fn) => { unauthorizedHandler = fn; };
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/google'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && safeStorage.get(STORAGE_KEYS.token) && !PUBLIC_AUTH_PATHS.some((p) => url.startsWith(p))) unauthorizedHandler?.();
    return Promise.reject(error);
  }
);

// Every successful API answer looks like { message, data, pagination? }
export const unwrap = (response) => response.data.data;
// Paginated lists: { items, pagination, ...extra keys such as summary }
export const unwrapList = (response) => {
  const { data, pagination, message, ...extra } = response.data; // eslint-disable-line no-unused-vars
  return { items: data, pagination, ...extra };
};
// Sign images are served by the API. imagePath is relative to the API base URL.
export const apiAssetUrl = (path) => (/^(https?:|data:|blob:)/.test(path) ? path : `${API_BASE_URL}${path}`);
export default api;
