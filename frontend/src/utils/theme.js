import { STORAGE_KEYS, safeStorage } from '../constants/storageKeys.js';

// Light/dark theme. Stored per browser; the first visit follows the device setting.
export const getTheme = () => safeStorage.get(STORAGE_KEYS.theme) || (window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
export function applyTheme(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.bsTheme = theme; // Bootstrap's own light/dark colours
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f4f6fb' : '#070b16');
}
export function setTheme(theme) { safeStorage.set(STORAGE_KEYS.theme, theme); applyTheme(theme); }
