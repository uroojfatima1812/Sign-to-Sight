import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePagedQuery from '../hooks/usePagedQuery.js';
import { listMyQuestions, deleteMyQuestion, listInbox, answerQuestion } from '../services/questionService.js';
import { errMsg } from '../utils/errors.js';
import { fmtDate } from '../utils/format.js';
import { ROUTES } from '../constants/routes.js';
import { CAN_RECORD } from '../constants/roles.js';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import EmptyState from '../components/EmptyState';

const TABS = ['', 'open', 'answered'];

function QuestionCard({ q, teacher, onChanged, onError }) {
  const { t } = useLang();
  const [answer, setAnswer] = useState(q.answer);
  const [busy, setBusy] = useState(false);
  const lectureTitle = q.lecture?.title || t('nt.unavailable');

  const send = async () => {
    if (!answer.trim()) return;
    setBusy(true);
    try { await answerQuestion(q._id, answer); onChanged(t('q.sent')); } catch (e) { onError(errMsg(e)); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(t('q.confirmDelete'))) return;
    try { await deleteMyQuestion(q._id); onChanged(t('q.deleted')); } catch (e) { onError(errMsg(e)); }
  };

  return (
    <article className="panel mb-3">
      <div className="d-flex justify-content-between flex-wrap gap-2 small text-muted mb-2">
        <span>
          {q.lecture?._id ? <Link to={ROUTES.lecture(q.lecture._id)}>{lectureTitle}</Link> : lectureTitle}
          {teacher && ` · ${q.student?.name || t('ld.deletedUser')}`}
        </span>
        <span>{fmtDate(q.createdAt)} · <span className={`badge ${q.status === 'answered' ? 'text-bg-success' : 'text-bg-warning'}`}>{t(`q.status.${q.status}`)}</span></span>
      </div>
      {q.captionText && <blockquote className="note-quote mb-2" dir="auto">{q.captionText}</blockquote>}
      <p className="mb-2" dir="auto"><strong>{q.text}</strong></p>
      {teacher ? (
        <>
          <textarea className="form-control mb-2" rows="2" maxLength={1000} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder={t('q.answerPh')} aria-label={t('q.answer')} dir="auto" />
          <button className="btn btn-sm btn-primary" onClick={send} disabled={busy || !answer.trim()}>{q.status === 'answered' ? t('q.update') : t('q.send')}</button>
        </>
      ) : (
        <>
          {q.answer ? <div className="q-answer" dir="auto"><small className="text-muted d-block">{t('q.answeredBy', { name: q.teacher?.name || '' })}</small>{q.answer}</div> : <p className="text-muted small mb-2">{t('q.waiting')}</p>}
          <button className="btn btn-sm btn-outline-danger mt-2" onClick={remove}>{t('common.delete')}</button>
        </>
      )}
    </article>
  );
}

export default function Questions() {
  const { t } = useLang();
  const { user } = useAuth();
  const teacher = CAN_RECORD(user.role);
  const list = usePagedQuery(teacher ? listInbox : listMyQuestions, { limit: 8, initialFilters: { status: teacher ? 'open' : '' } });
  const [ok, setOk] = useState('');
  const status = list.filters.status || '';

  return (
    <div className="container py-4" style={{ maxWidth: 860 }}>
      <h1 className="h3 mb-3">{teacher ? t('q.inbox') : t('q.mine')}</h1>
      <Alert onClose={() => list.setError('')}>{list.error}</Alert>
      <Alert type="success" onClose={() => setOk('')}>{ok}</Alert>
      <div className="d-flex flex-wrap gap-2 mb-3 align-items-center">
        <div className="btn-group" role="group" aria-label={t('q.filter')}>
          {TABS.map((s) => <button key={s || 'all'} type="button" className={`btn btn-sm ${status === s ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => list.setFilter('status', s)} aria-pressed={status === s}>{s ? t(`q.status.${s}`) : t('common.all')}</button>)}
        </div>
        <SearchInput value={list.q} onChange={list.setQ} placeholder={t('q.search')} />
      </div>
      {!list.items ? <Spinner /> : list.items.length === 0 ? <EmptyState>{teacher ? t('q.emptyTeacher') : t('q.emptyStudent')}</EmptyState> : (
        <div className={list.loading ? 'is-loading' : ''}>
          {list.items.map((q) => <QuestionCard key={q._id + q.status} q={q} teacher={teacher} onError={list.setError} onChanged={(m) => { setOk(m); list.reload(); }} />)}
        </div>
      )}
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />
    </div>
  );
}
