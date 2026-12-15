import { useLang } from '../context/LangContext';

export default function Alert({ type = 'danger', children, onClose }) {
  const { t } = useLang();
  if (!children) return null;
  return (
    <div className={`alert alert-${type} d-flex justify-content-between align-items-start`} role="alert">
      <div>{children}</div>
      {onClose && <button type="button" className="btn-close" aria-label={t('common.dismiss')} onClick={onClose} />}
    </div>
  );
}
