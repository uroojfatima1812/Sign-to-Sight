import { useEffect } from 'react';
import { useLang } from '../context/LangContext';

export default function Modal({ title, onClose, children }) {
  const { t } = useLang();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="sts-backdrop" onMouseDown={onClose}>
      <div className="sts-modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 m-0">{title}</h2>
          <button className="btn-close" aria-label={t('common.close')} onClick={onClose} />
        </div>
        {children}
      </div>
    </div>
  );
}
