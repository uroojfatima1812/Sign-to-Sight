import { useState } from 'react';
import usePagedQuery from '../hooks/usePagedQuery.js';
import { listMyFeedback, sendFeedback } from '../services/feedbackService.js';
import { errMsg } from '../utils/errors.js';
import { fmtDate } from '../utils/format.js';
import { useLang } from '../context/LangContext';
import Alert from '../components/Alert';
import Pagination from '../components/Pagination';
import SortSelect from '../components/SortSelect';

const SORTS = [
  { value: 'createdAt:desc', labelKey: 'sort.newest' },
  { value: 'createdAt:asc', labelKey: 'sort.oldest' },
  { value: 'rating:desc', labelKey: 'sort.ratingDesc' },
  { value: 'rating:asc', labelKey: 'sort.ratingAsc' },
];
const STATUS_CLASS = { resolved: 'success', reviewed: 'info', open: 'secondary' };

export default function Feedback() {
  const { t } = useLang();
  const list = usePagedQuery(listMyFeedback, { limit: 5 });
  const [form, setForm] = useState({ subject: '', message: '', rating: 5 });
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return setMsg({ type: 'danger', text: t('fb.errFill') });
    setBusy(true);
    try {
      await sendFeedback(form);
      setForm({ subject: '', message: '', rating: 5 });
      setMsg({ type: 'success', text: t('fb.thanks') });
      list.setPage(1);
      list.reload();
    } catch (err) {
      setMsg({ type: 'danger', text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container py-4" style={{ maxWidth: 760 }}>
      <h1 className="h3 mb-1">{t('nav.feedback')}</h1>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>
      <form className="panel mb-4" onSubmit={submit}>
        <label className="form-label" htmlFor="fs">{t('fb.subject')}</label>
        <input id="fs" className="form-control mb-3" maxLength={100} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        <label className="form-label" htmlFor="fm">{t('fb.message')}</label>
        <textarea id="fm" rows="4" className="form-control mb-3" maxLength={1500} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
        <label className="form-label" htmlFor="fr">{t('fb.rating')}</label>
        <select id="fr" className="form-select mb-3" style={{ maxWidth: 220 }} value={form.rating} onChange={(e) => setForm({ ...form, rating: +e.target.value })}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{t('fb.outOf', { n })}</option>)}
        </select>
        <button className="btn btn-primary" disabled={busy}>{t('fb.send')}</button>
      </form>

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
        <h2 className="h5 m-0">{t('fb.previous')}</h2>
        <SortSelect value={list.sortValue} onChange={list.setSortValue} options={SORTS} />
      </div>
      <Alert onClose={() => list.setError('')}>{list.error}</Alert>
      {list.items && list.items.length === 0 && <p className="text-muted">{t('fb.none')}</p>}
      <div className={list.loading ? 'is-loading' : ''}>
        {(list.items || []).map((f) => (
          <div className="panel mb-2" key={f._id}>
            <div className="d-flex justify-content-between"><strong>{f.subject}</strong><span className={`badge text-bg-${STATUS_CLASS[f.status] || 'secondary'}`}>{t(`fb.status.${f.status}`)}</span></div>
            <div className="small text-muted mb-2">{fmtDate(f.createdAt)} · {t('fb.rated', { n: f.rating })}</div>
            <div>{f.message}</div>
            {f.adminReply && <div className="reply mt-2"><strong>{t('fb.reply')}</strong> {f.adminReply}</div>}
          </div>
        ))}
      </div>
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />
    </div>
  );
}
