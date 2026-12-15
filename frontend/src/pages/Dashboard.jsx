import { Link } from 'react-router-dom';
import usePagedQuery from '../hooks/usePagedQuery.js';
import { listMyLectures, deleteLecture } from '../services/lectureService.js';
import { errMsg } from '../utils/errors.js';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { CAN_RECORD } from '../constants/roles.js';
import { ROUTES } from '../constants/routes.js';
import RoleBadge from '../components/RoleBadge';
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
  { value: 'wordCount:desc', labelKey: 'sort.wordsDesc' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useLang();
  const canLive = CAN_RECORD(user.role);
  const list = usePagedQuery(listMyLectures, { limit: 9 });
  const summary = list.extra.summary || { lectures: 0, words: 0 };

  const remove = async (l) => {
    if (!window.confirm(t('dash.confirmDelete', { title: l.title }))) return;
    try {
      await deleteLecture(l._id);
      list.reload();
    } catch (e) {
      list.setError(errMsg(e));
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">{t('dash.hello', { name: user.name.split(' ')[0] })} <RoleBadge role={user.role} /></h1>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          {canLive && <Link to={ROUTES.live} className="btn btn-primary">{t('nav.live')}</Link>}
          {canLive && <Link to={ROUTES.video} className="btn btn-outline-secondary">{t('home.cta.video')}</Link>}
        </div>
      </div>

      <Alert onClose={() => list.setError('')}>{list.error}</Alert>

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3"><div className="stat"><div className="stat-num">{summary.lectures}</div><div className="stat-label">{t('dash.stat.lectures')}</div></div></div>
        <div className="col-6 col-md-3"><div className="stat"><div className="stat-num">{summary.words}</div><div className="stat-label">{t('dash.stat.words')}</div></div></div>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        <SearchInput value={list.q} onChange={list.setQ} placeholder={t('dash.search')} />
        <SortSelect value={list.sortValue} onChange={list.setSortValue} options={SORTS} />
        <ClassFilter value={list.filters.course || ''} onChange={(v) => list.setFilter('course', v)} />
      </div>

      {!list.items ? <Spinner /> : list.items.length === 0 ? (
        <EmptyState action={!list.q && canLive && <Link to={ROUTES.live} className="btn btn-primary">{t('dash.first')}</Link>}>
          {list.q ? t('dash.noMatch') : t('dash.empty')}
        </EmptyState>
      ) : (
        <div className={`row g-3 ${list.loading ? 'is-loading' : ''}`} aria-busy={list.loading}>
          {list.items.map((l) => (
            <div className="col-md-6 col-lg-4" key={l._id}><LectureCard lecture={l} badges onDelete={remove} /></div>
          ))}
        </div>
      )}
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />
    </div>
  );
}
