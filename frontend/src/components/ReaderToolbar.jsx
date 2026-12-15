import { useLang } from '../context/LangContext';

export const READER_MIN = 16;
export const READER_MAX = 64;

// Reading controls for a lecture: text size, high contrast, show/hide sign cards.
export default function ReaderToolbar({ size, onSize, contrast, onContrast, showSigns, onShowSigns }) {
  const { t } = useLang();
  const set = (n) => onSize(Math.min(READER_MAX, Math.max(READER_MIN, n)));
  return (
    <div className="reader-toolbar" role="toolbar" aria-label={t('rd.toolbar')}>
      <div className="btn-group btn-group-sm" role="group" aria-label={t('rd.size', { n: size })}>
        <button type="button" className="btn btn-outline-secondary" onClick={() => set(size - 4)} disabled={size <= READER_MIN} aria-label={t('rd.smaller')}>A−</button>
        <span className="btn btn-outline-secondary disabled reader-size">{size}px</span>
        <button type="button" className="btn btn-outline-secondary" onClick={() => set(size + 4)} disabled={size >= READER_MAX} aria-label={t('rd.bigger')}>A+</button>
      </div>
      <div className="form-check form-switch m-0">
        <input id="rd-contrast" className="form-check-input" type="checkbox" role="switch" checked={contrast} onChange={(e) => onContrast(e.target.checked)} />
        <label className="form-check-label small" htmlFor="rd-contrast">{t('rd.contrast')}</label>
      </div>
      <div className="form-check form-switch m-0">
        <input id="rd-signs" className="form-check-input" type="checkbox" role="switch" checked={showSigns} onChange={(e) => onShowSigns(e.target.checked)} />
        <label className="form-check-label small" htmlFor="rd-signs">{t('rd.signs')}</label>
      </div>
    </div>
  );
}
