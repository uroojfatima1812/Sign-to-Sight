import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { STORAGE_KEYS, safeStorage } from '../constants/storageKeys.js';
import { setUnauthorizedHandler } from '../services/api.js';
import { fetchMe, loginRequest, registerRequest, googleLoginRequest } from '../services/authService.js';
import { clearPrivateCaches } from '../utils/offline.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!safeStorage.get(STORAGE_KEYS.token));
  const [sessionExpired, setSessionExpired] = useState(false);

  const clearSession = useCallback(() => {
    clearPrivateCaches();
    safeStorage.remove(STORAGE_KEYS.token);
    safeStorage.remove(STORAGE_KEYS.role);
    setUser(null);
  }, []);

  // Any request answered with 401 while logged in means the saved login is no longer valid
  useEffect(() => {
    setUnauthorizedHandler(() => { clearSession(); setSessionExpired(true); });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    if (!safeStorage.get(STORAGE_KEYS.token)) return;
    // A 401 is handled above. A network failure keeps the saved login so a short outage does not log everyone out.
    fetchMe().then(setUser).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleAuth = useCallback((data) => {
    safeStorage.set(STORAGE_KEYS.token, data.token);
    safeStorage.set(STORAGE_KEYS.role, data.user.role);
    setSessionExpired(false);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(() => ({
    user, setUser, loading, sessionExpired,
    login: async (email, password) => handleAuth(await loginRequest(email, password)),
    register: async (payload) => handleAuth(await registerRequest(payload)),
    googleLogin: async (credential, extra) => handleAuth(await googleLoginRequest(credential, extra)),
    // After a password change the server returns a fresh token for this device
    replaceToken: (token) => safeStorage.set(STORAGE_KEYS.token, token),
    logout: () => { clearSession(); setSessionExpired(false); },
  }), [user, loading, sessionExpired, handleAuth, clearSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
