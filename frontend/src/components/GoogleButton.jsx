import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import useAuthConfig from '../hooks/useAuthConfig';
import { errMsg } from '../utils/errors.js';
import { homeFor } from '../constants/roles.js';

// "Continue with Google" using Google Identity Services. Google draws the real button (and its own
// consent popup); we only receive a signed ID token, which the server checks before logging in.
let gsiPromise = null;
const loadGsi = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  gsiPromise = gsiPromise || new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = resolve;
    s.onerror = () => { gsiPromise = null; reject(new Error('gsi')); };
    document.head.appendChild(s);
  });
  return gsiPromise;
};

// role / inviteCode only matter when this creates a brand-new account (Register page)
export default function GoogleButton({ role, inviteCode, onError }) {
  const cfg = useAuthConfig();
  const { googleLogin } = useAuth();
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const box = useRef(null);
  const latest = useRef({});
  const [failed, setFailed] = useState(false);
  latest.current = { role, inviteCode, onError, navigate, from: location.state?.from, t };

  useEffect(() => {
    if (!cfg?.googleClientId) return undefined;
    let cancelled = false;
    loadGsi()
      .then(() => {
        if (cancelled || !box.current) return;
        window.google.accounts.id.initialize({
          client_id: cfg.googleClientId,
          callback: async ({ credential }) => {
            const c = latest.current;
            try {
              const user = await googleLogin(credential, { role: c.role, inviteCode: c.inviteCode });
              c.navigate(c.from || homeFor(user.role), { replace: true });
            } catch (err) {
              c.onError?.(errMsg(err));
            }
          },
        });
        box.current.innerHTML = '';
        window.google.accounts.id.renderButton(box.current, {
          type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'left',
          width: Math.min(400, box.current.offsetWidth || 320), locale: lang,
        });
      })
      .catch(() => setFailed(true));
    return () => { cancelled = true; };
  }, [cfg, lang, googleLogin]);

  if (!cfg) return null;

  // Not configured yet: show the button disabled so the page is complete, with a hint for whoever sets up the server
  if (!cfg.googleClientId) {
    return (
      <div className="google-wrap">
        <button type="button" className="btn btn-outline-secondary w-100 google-fallback" disabled>
          <span className="g-mark" aria-hidden="true">G</span> {t('google.continue')}
        </button>
        <div className="form-text">{t('google.notConfigured')}</div>
      </div>
    );
  }
  return (
    <div className="google-wrap">
      <div ref={box} className="google-box" aria-label={t('google.continue')} />
      {failed && <div className="form-text text-danger">{t('google.failed')}</div>}
    </div>
  );
}
