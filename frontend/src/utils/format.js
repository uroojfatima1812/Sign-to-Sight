import { getLang } from './i18n.js';

// Urdu pages show Latin digits for dates so numbers stay easy to read next to English parts
const locale = () => (getLang() === 'ur' ? 'ur-PK-u-nu-latn' : undefined);
export const fmtDate = (d) => (d ? new Date(d).toLocaleString(locale() || [], { dateStyle: 'medium', timeStyle: 'short' }) : '-');
export const fmtTime = (d) => new Date(d).toLocaleTimeString(locale() || [], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const mmss = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
