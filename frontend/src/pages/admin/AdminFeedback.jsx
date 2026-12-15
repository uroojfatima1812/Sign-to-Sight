import { useState } from 'react';
import usePagedQuery from '../../hooks/usePagedQuery.js';
import { listAllFeedback, updateFeedback, deleteFeedback } from '../../services/adminService.js';
import { errMsg } from '../../utils/errors.js';
import { fmtDate } from '../../utils/format.js';
import { useLang } from '../../context/LangContext';
import Alert from '../../components/Alert';
import Pagination from '../../components/Pagination';
import SortSelect from '../../components/SortSelect';
import Spinner from '../../components/Spinner';

const STATUSES = ['open', 'reviewed', 'resolved'];
const SORTS = [
  { value: 'createdAt:desc', labelKey: 'sort.newest' },
  { value: 'createdAt:asc', labelKey: 'sort.oldest' },
  { value: 'rating:desc', labelKey: 'sort.ratingDesc' },
  { value: 'rating:asc', labelKey: 'sort.ratingAsc' },
];

function Item({ f, onChanged, onError }) {
  const { t } = useLang();
  const [status, setStatus] = useState(f.status);
  const [reply, setReply] = useState(f.adminReply || '');

  const save = async () => {
    try { await updateFeedback(f._id, { status, adminReply: reply }); onChanged(t('fb.admin.updated')); }
    catch (e) { onError(errMsg(e)); }
  };
  const remove = async () => {
    if (!window.confirm(t('fb.admin.confirmDelete'))) return;
    try { await deleteFeedback(f._id); onChanged(t('fb.admin.deleted')); }
    catch (e) { onError(errMsg(e)); }
  };

  return (
    <div className="panel mb-3">
      <div className="d-flex justify-content-between flex-wrap gap-2">
        <strong>{f.subject}</strong>
        <span className="small text-muted">{f.user?.name || t('fb.admin.deletedUser')} · {fmtDate(f.createdAt)} · {t('fb.admin.rated', { n: f.rating })}</span>
      </div>
      <p className="my-2">{f.message}</p>
      <div className="row g-2 align-items-start">
        <div className="col-md-8">
          <textarea className="form-control" rows="2" placeholder={t('fb.admin.replyPh')} value={reply} onChange={(e) => setReply(e.target.value)} aria-label={t('fb.admin.reply')} />
        </div>
        <div className="col-md-4 d-flex flex-column gap-2">
          <select className="form-select form-select-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('fb.admin.status')}>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`fb.status.${s}`)}</option>)}
          </select>
          <div className="d-flex gap-2">
            <button className="btn btn-sm btn-primary" onClick={save}>{t('fb.admin.save')}</button>
            <button className="btn btn-sm btn-outline-danger" onClick={remove}>{t('common.delete')}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminFeedback() {
  const { t } = useLang();
  const list = usePagedQuery(listAllFeedback, { limit: 6 });
  const [ok, setOk] = useState('');

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 m-0">{t('fb.admin.title')}</h1>
        <div className="d-flex gap-2">
          <SortSelect value={list.sortValue} onChange={list.setSortValue} options={SORTS} />
          <select className="form-select" style={{ maxWidth: 170 }} value={list.filters.status || ''} onChange={(e) => list.setFilter('status', e.target.value)} aria-label={t('fb.admin.filter')}>
            <option value="">{t('common.all')}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`fb.status.${s}`)}</option>)}
          </select>
        </div>
      </div>
      <Alert onClose={() => list.setError('')}>{list.error}</Alert>
      <Alert type="success" onClose={() => setOk('')}>{ok}</Alert>
      {!list.items ? <Spinner /> : list.items.length === 0 ? <div className="panel text-center py-4">{t('fb.admin.none')}</div> : (
        <div className={list.loading ? 'is-loading' : ''}>
          {list.items.map((f) => <Item key={f._id + f.updatedAt} f={f} onError={list.setError} onChanged={(m) => { setOk(m); list.reload(); }} />)}
        </div>
      )}
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />
    </>
  );
}
