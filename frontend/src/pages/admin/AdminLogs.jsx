import usePagedQuery from '../../hooks/usePagedQuery.js';
import { listLogs } from '../../services/adminService.js';
import { fmtDate } from '../../utils/format.js';
import { useLang } from '../../context/LangContext';
import Alert from '../../components/Alert';
import Pagination from '../../components/Pagination';
import SearchInput from '../../components/SearchInput';
import SortableTh from '../../components/SortableTh';
import Spinner from '../../components/Spinner';

export default function AdminLogs() {
  const { t } = useLang();
  const list = usePagedQuery(listLogs, { limit: 15 });

  return (
    <>
      <h1 className="h3 mb-3">{t('lg.title')}</h1>
      <SearchInput value={list.q} onChange={list.setQ} placeholder={t('common.search')} />
      <Alert onClose={() => list.setError('')}>{list.error}</Alert>
      {!list.items ? <Spinner /> : (
        <div className={`panel p-0 ${list.loading ? 'is-loading' : ''}`}>
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <SortableTh field="createdAt" list={list}>{t('lg.when')}</SortableTh>
                  <SortableTh field="userName" list={list}>{t('lg.user')}</SortableTh>
                  <SortableTh field="action" list={list}>{t('lg.action')}</SortableTh>
                  <th>{t('lg.details')}</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((l) => (
                  <tr key={l._id}><td className="text-nowrap text-muted">{fmtDate(l.createdAt)}</td><td>{l.userName}</td><td><code>{l.action}</code></td><td className="text-muted">{l.details}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />
    </>
  );
}
