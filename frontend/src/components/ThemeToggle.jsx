import { useState } from 'react';
import { useLang } from '../context/LangContext';
import { getTheme, setTheme } from '../utils/theme.js';

// Sun / moon button: switches the whole site between light and dark
export default function ThemeToggle() {
  const { t } = useLang();
  const [theme, setLocal] = useState(getTheme);
  const next = theme === 'light' ? 'dark' : 'light';
  const toggle = () => { setTheme(next); setLocal(next); };
  return (
    <button type="button" className="btn btn-sm btn-outline-secondary theme-btn" onClick={toggle} aria-label={t(next === 'light' ? 'theme.toLight' : 'theme.toDark')} title={t(next === 'light' ? 'theme.toLight' : 'theme.toDark')}>
      {theme === 'light'
        ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
        : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>}
    </button>
  );
}
