import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePagedQuery from '../hooks/usePagedQuery.js';
import { listNotes, updateNote, deleteNote } from '../services/noteService.js';
import { errMsg } from '../utils/errors.js';
import { fmtDate } from '../utils/format.js';
import { ROUTES } from '../constants/routes.js';
import { useLang } from '../context/LangContext';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import SortSelect from '../components/SortSelect';
import EmptyState from '../components/EmptyState';

const SORTS = [
  { value: 'createdAt:desc', labelKey: 'sort.newest' },
  { value: 'createdAt:asc', labelKey: 'sort.oldest' },
];

export default function Notes() {
  const { t } = useLang();
  const list = usePagedQuery(listNotes, { limit: 8 });
  const [ok, setOk] = useState('');
  const [editing, setEditing] = useState(null); // { id, text }

  const save = async () => {
    try { await updateNote(editing.id, editing.text); setEditing(null); setOk(t('nt.updated')); list.reload(); }
    catch (e) { list.setError(errMsg(e)); }
  };
  const remove = async (n) => {
    if (!window.confirm(t('nt.confirmDelete'))) return;
    try { await deleteNote(n._id); setOk(t('nt.deleted')); list.reload(); }
    catch (e) { list.setError(errMsg(e)); }
  };

  return (
    <div className="container py-4" style={{ maxWidth: 860 }}>
      <h1 className="h3 mb-1">{t('nt.title')}</h1>
      <Alert onClose={() => list.setError('')}>{list.error}</Alert>
      <Alert type="success" onClose={() => setOk('')}>{ok}</Alert>
      <div className="d-flex flex-wrap gap-2 mb-3">
        <SearchInput value={list.q} onChange={list.setQ} placeholder={t('nt.search')} />
        <SortSelect value={list.sortValue} onChange={list.setSortValue} options={SORTS} />
      </div>
      {!list.items ? <Spinner /> : list.items.length === 0 ? (
        <EmptyState>{list.q ? t('dash.noMatch') : t('nt.empty')}</EmptyState>
      ) : (
        <div className={list.loading ? 'is-loading' : ''}>
          {list.items.map((n) => (
            <article className="panel mb-3" key={n._id}>
              <div className="d-flex justify-content-between flex-wrap gap-2 small text-muted mb-2">
                <span>
                  {n.lecture && n.accessible
                    ? <Link to={ROUTES.lecture(n.lecture._id)}>{n.lecture.title}</Link>
                    : <span>{n.lecture?.title || t('nt.unavailable')}{n.lecture && !n.accessible && ` (${t('nt.unavailable')})`}</span>}
                </span>
                <span>{fmtDate(n.createdAt)}</span>
              </div>
              <blockquote className="note-quote mb-2" dir="auto">{n.captionText}</blockquote>
              {editing?.id === n._id ? (
                <>
                  <textarea className="form-control mb-2" rows="3" maxLength={1000} value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} aria-label={t('rd.noteLabel')} autoFocus />
                  <div className="d-flex gap-2">
                    <button className="btn btn-sm btn-primary" onClick={save}>{t('rd.saveNote')}</button>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => setEditing(null)}>{t('common.cancel')}</button>
                  </div>
                </>
              ) : (
                <>
                  {n.text && <p className="mb-2" dir="auto">{n.text}</p>}
                  <div className="d-flex gap-2">
                    <button className="btn btn-sm btn-outline-primary" onClick={() => setEditing({ id: n._id, text: n.text })}>{n.text ? t('rd.editNote') : t('rd.addNote')}</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(n)}>{t('common.delete')}</button>
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      )}
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />
    </div>
  );
}
