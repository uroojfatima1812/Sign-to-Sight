import { useLang } from '../context/LangContext';

// options: [{ value: 'createdAt:desc', labelKey: 'sort.newest' }, ...]
export default function SortSelect({ value, onChange, options, label, maxWidth = 200 }) {
  const { t } = useLang();
  return (
    <select className="form-select" style={{ maxWidth }} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label || t('common.sortBy')}>
      {options.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
    </select>
  );
}
