// Translation outside React components (services, hooks, error helpers).
// LangContext keeps `currentLang` in sync, so tr() always answers in the language on screen.
import { translations } from '../constants/translations.js';
import { STORAGE_KEYS, safeStorage } from '../constants/storageKeys.js';

let currentLang = safeStorage.get(STORAGE_KEYS.lang) === 'ur' ? 'ur' : 'en';
export const getLang = () => currentLang;
export const setCurrentLang = (lang) => { currentLang = lang; };

export function translate(lang, key, vars) {
  let s = translations[lang]?.[key] ?? translations.en[key] ?? key;
  if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));
  return s;
}
export const tr = (key, vars) => translate(currentLang, key, vars);
