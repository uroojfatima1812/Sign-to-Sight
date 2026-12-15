import { useEffect, useState } from 'react';
import { fetchAuthConfig } from '../services/authService.js';

// Which sign-in options the server switched on (Google client id, teacher invite code). Cached for the session.
let cached = null;
let pending = null;
export default function useAuthConfig() {
  const [cfg, setCfg] = useState(cached);
  useEffect(() => {
    if (cached) return;
    pending = pending || fetchAuthConfig().then((c) => (cached = c)).catch(() => (cached = { googleClientId: null, teacherCodeRequired: false }));
    pending.then(setCfg);
  }, []);
  return cfg; // null while loading
}
