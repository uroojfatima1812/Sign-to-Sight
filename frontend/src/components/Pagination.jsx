import { useLang } from '../context/LangContext';

// Takes the `pagination` object returned by the API: { page, limit, totalRecords, totalPages }
// (manual 6.6: show the pagination information from the backend instead of calculating it from the current page)
export default function Pagination({ pagination, onChange, disabled = false }) {
  const { t } = useLang();
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, totalRecords } = pagination;
  return (
    <nav className="d-flex justify-content-center align-items-center flex-wrap gap-3 mt-3" aria-label={t('common.pagination')}>
      <button className="btn btn-sm btn-outline-secondary" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>{t('common.prev')}</button>
      <span className="small text-muted">{t('common.pageOf', { page, pages: totalPages })} · {totalRecords}</span>
      <button className="btn btn-sm btn-outline-secondary" disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)}>{t('common.next')}</button>
    </nav>
  );
}
