import { tr } from './i18n.js';

// Turns any failed request into one readable sentence in the current language.
export const errMsg = (e) => {
  if (e?.response?.data?.message) return e.response.data.message;
  if (isCanceled(e)) return '';
  if (e?.request && !e.response) return tr('err.network');
  return tr('err.generic');
};
export function isCanceled(e) { return e?.code === 'ERR_CANCELED' || e?.name === 'CanceledError'; }
