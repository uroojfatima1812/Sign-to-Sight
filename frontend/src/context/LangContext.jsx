import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations, LANG_META } from '../constants/translations.js';
import { STORAGE_KEYS, safeStorage } from '../constants/storageKeys.js';
import { setCurrentLang, translate } from '../utils/i18n.js';

const LangContext = createContext(null);
export const useLang = () => useContext(LangContext);

export const readLang = () => {
  const saved = safeStorage.get(STORAGE_KEYS.lang);
  return saved && LANG_META[saved] ? saved : 'en';
};

// Bootstrap ships a separate right-to-left build. A dynamic import means only the build that is needed
// is downloaded (a code-splitting point, manual 6.3); it is swapped when the language changes.
const bootstrapCss = {
  ltr: () => import('bootstrap/dist/css/bootstrap.min.css?inline'),
  rtl: () => import('bootstrap/dist/css/bootstrap.rtl.min.css?inline'),
};
export async function applyDocument(lang) {
  const { dir } = LANG_META[lang];
  const root = document.documentElement;
  root.lang = lang;
  root.dir = dir;
  setCurrentLang(lang);
  let el = document.getElementById('bs-css');
  if (el?.dataset.dir === dir) return;
  const css = (await bootstrapCss[dir]()).default;
  if (!el) {
    el = document.createElement('style');
    el.id = 'bs-css';
    document.head.prepend(el); // must come before our own CSS so our rules still win
  }
  el.textContent = css;
  el.dataset.dir = dir;
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(readLang);
  const setLang = useCallback((next) => {
    if (!LANG_META[next]) return;
    safeStorage.set(STORAGE_KEYS.lang, next);
    setCurrentLang(next);
    setLangState(next);
  }, []);
  useEffect(() => {
    applyDocument(lang);
    document.title = translations[lang]['meta.title'] || document.title;
  }, [lang]);
  // t('key', { name: 'Ali' }) -> translated string. Falls back to English, then to the key itself.
  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  const value = useMemo(() => ({ lang, setLang, t, dir: LANG_META[lang].dir, meta: LANG_META }), [lang, setLang, t]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
