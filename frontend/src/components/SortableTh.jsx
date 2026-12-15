import { useLang } from '../context/LangContext';

// Clickable table heading that sorts on the SERVER (calls list.toggleSort)
export default function SortableTh({ field, list, children, className = '' }) {
  const { t } = useLang();
  const active = list.sortBy === field;
  const arrow = !active ? '↕' : list.order === 'asc' ? '▲' : '▼';
  return (
    <th className={className} aria-sort={active ? (list.order === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="th-sort" onClick={() => list.toggleSort(field)} title={active ? t(list.order === 'asc' ? 'a11y.sortAsc' : 'a11y.sortDesc') : undefined}>
        {children} <span aria-hidden="true" className={active ? 'on' : ''}>{arrow}</span>
      </button>
    </th>
  );
}
