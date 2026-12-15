import { useLang } from '../context/LangContext';
import useMyClasses from '../hooks/useMyClasses.js';

// Choose which class a lecture belongs to ("" = every student when shared)
export default function ClassPicker({ id, value, onChange, className = 'form-select', compact = false }) {
  const { t } = useLang();
  const classes = useMyClasses();
  if (!classes.length) return null;
  if (compact) {
    return (
      <select id={id} className="form-select form-select-sm w-auto" value={value || ''} onChange={(e) => onChange(e.target.value)} aria-label={t('class.field')}>
        <option value="">{t('class.none')}</option>
        {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
      </select>
    );
  }
  return (
    <>
      <label className="form-label" htmlFor={id}>{t('class.field')}</label>
      <select id={id} className={`${className} mb-3`} value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t('class.none')}</option>
        {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
      </select>
    </>
  );
}
