// localStorage keys used by the app (kept in one place so they cannot drift apart)
export const STORAGE_KEYS = { token: 'sts_token', role: 'sts_role', lang: 'sts_lang', theme: 'sts_theme' };

export const safeStorage = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* storage blocked */ } },
};
