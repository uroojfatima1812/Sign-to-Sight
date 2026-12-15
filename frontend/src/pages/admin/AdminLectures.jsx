import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePagedQuery from '../../hooks/usePagedQuery.js';
import { listAllLectures, deleteAnyLecture } from '../../services/adminService.js';
import { shareLecture } from '../../services/lectureService.js';
import { errMsg } from '../../utils/errors.js';
import { fmtDate } from '../../utils/format.js';
import { ROUTES } from '../../constants/routes.js';
import { useLang } from '../../context/LangContext';
import Alert from '../../components/Alert';
import Pagination from '../../components/Pagination';
import SearchInput from '../../components/SearchInput';
import SortableTh from '../../components/SortableTh';
import Spinner from '../../components/Spinner';

export default function AdminLectures() {
  const { t } = useLang();
  const list = usePagedQuery(listAllLectures, { limit: 8 });
  const [ok, setOk] = useState('');
  const [error, setError] = useState('');

  const remove = async (l) => {
    if (!window.confirm(t('al.confirmDelete', { title: l.title }))) return;
    try { await deleteAnyLecture(l._id); setOk(t('al.deleted')); list.reload(); }
    catch (e) { setError(errMsg(e)); }
  };
  // Admin shares to teachers; teachers then share onward to students (admins can also publish to students directly)
  const share = async (l, audience) => {
    try { await shareLecture(l._id, audience); list.reload(); }
    catch (e) { setError(errMsg(e)); }
  };

  return (
    <>
      <h1 className="h3 mb-1">{t('admin.nav.lectures')}</h1>
      <p className="text-muted">{t('al.hint')}</p>
      <Alert onClose={() => { setError(''); list.setError(''); }}>{error || list.error}</Alert>
      <Alert type="success" onClose={() => setOk('')}>{ok}</Alert>
      <SearchInput value={list.q} onChange={list.setQ} placeholder={t('al.search')} />
      {!list.items ? <Spinner /> : (
        <div className={`panel p-0 ${list.loading ? 'is-loading' : ''}`}>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead><tr><SortableTh field="title" list={list}>{t('al.title')}</SortableTh><th>{t('al.owner')}</th><SortableTh field="captionCount" list={list}>{t('common.captions')}</SortableTh><SortableTh field="wordCount" list={list}>{t('common.words')}</SortableTh><th>{t('al.sharedWith')}</th><SortableTh field="createdAt" list={list}>{t('al.created')}</SortableTh><th className="text-end">{t('au.actions')}</th></tr></thead>
              <tbody>
                {list.items.length === 0 && <tr><td colSpan="7" className="text-center text-muted py-4">{t('al.none')}</td></tr>}
                {list.items.map((l) => (
                  <tr key={l._id}>
                    <td>{l.title}</td>
                    <td>{l.user?.name || t('al.deletedUser')}</td>
                    <td>{l.captionCount}</td>
                    <td>{l.wordCount}</td>
                    <td>
                      {l.sharedWithTeachers && <span className="badge text-bg-info me-1">{t('role.teacher.plural')}</span>}
                      {l.isShared && <span className="badge text-bg-success">{t('role.student.plural')}</span>}
                      {!l.sharedWithTeachers && !l.isShared && <span className="badge text-bg-secondary">{t('al.private')}</span>}
                    </td>
                    <td className="small text-muted">{fmtDate(l.createdAt)}</td>
                    <td className="text-end text-nowrap">
                      <Link to={ROUTES.lecture(l._id)} className="btn btn-sm btn-outline-primary me-1">{t('al.view')}</Link>
                      <button className="btn btn-sm btn-outline-info me-1" onClick={() => share(l, 'teachers')}>{l.sharedWithTeachers ? t('al.unshareTeachers') : t('al.shareTeachers')}</button>
                      <button className="btn btn-sm btn-outline-success me-1" onClick={() => share(l, 'students')}>{l.isShared ? t('al.unshareStudents') : t('al.shareStudents')}</button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => remove(l)}>{t('common.delete')}</button>
                    </td>
                  </tr>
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
