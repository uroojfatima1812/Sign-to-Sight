import usePagedQuery from '../hooks/usePagedQuery.js';
import { listSharedLectures } from '../services/lectureService.js';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import ClassFilter from '../components/ClassFilter';
import SortSelect from '../components/SortSelect';
import LectureCard from '../components/LectureCard';
import EmptyState from '../components/EmptyState';

const SORTS = [
  { value: 'createdAt:desc', labelKey: 'sort.newest' },
  { value: 'createdAt:asc', labelKey: 'sort.oldest' },
  { value: 'title:asc', labelKey: 'sort.titleAsc' },
  { value: 'title:desc', labelKey: 'sort.titleDesc' },
];

export default function SharedLectures() {
  const { t } = useLang();
  const { user } = useAuth();
  const isStudent = user?.role === 'student';
  const list = usePagedQuery(listSharedLectures, { limit: 9 });

  return (
    <div className="container py-4">
      <h1 className="h3 mb-1">{isStudent ? t('nav.recorded') : t('nav.shared')}</h1>
      <Alert onClose={() => list.setError('')}>{list.error}</Alert>
      <div className="d-flex flex-wrap gap-2 mb-3">
        <SearchInput value={list.q} onChange={list.setQ} placeholder={t('shared.search')} />
        <SortSelect value={list.sortValue} onChange={list.setSortValue} options={SORTS} />
        <ClassFilter value={list.filters.course || ''} onChange={(v) => list.setFilter('course', v)} />
      </div>
      {!list.items ? <Spinner /> : list.items.length === 0 ? (
        <EmptyState>{list.q ? t('dash.noMatch') : t('shared.empty')}</EmptyState>
      ) : (
        <div className={`row g-3 ${list.loading ? 'is-loading' : ''}`} aria-busy={list.loading}>
          {list.items.map((l) => (
            <div className="col-md-6 col-lg-4" key={l._id}><LectureCard lecture={l} showOwner badges={!isStudent} /></div>
          ))}
        </div>
      )}
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />
    </div>
  );
}
