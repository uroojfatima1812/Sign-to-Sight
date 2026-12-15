import { useState } from 'react';
import usePagedQuery from '../hooks/usePagedQuery.js';
import { listCourses, createCourse, newCourseCode, deleteCourse, listMembers, joinCourse, listJoinedCourses, leaveCourse } from '../services/courseService.js';
import { errMsg } from '../utils/errors.js';
import { fmtDate } from '../utils/format.js';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { CAN_RECORD } from '../constants/roles.js';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { useEffect } from 'react';

function Members({ course, onClose }) {
  const { t } = useLang();
  const [rows, setRows] = useState(null);
  useEffect(() => { listMembers(course._id, { limit: 100 }).then((r) => setRows(r.items)).catch(() => setRows([])); }, [course._id]);
  return (
    <Modal title={t('class.members', { name: course.name })} onClose={onClose}>
      {!rows ? <Spinner /> : rows.length === 0 ? <p className="text-muted mb-0">{t('class.noMembers')}</p> : (
        <ul className="list-group">
          {rows.map((m) => <li className="list-group-item d-flex justify-content-between" key={m._id}><span>{m.name}</span><small className="text-muted" dir="ltr">{m.email}</small></li>)}
        </ul>
      )}
    </Modal>
  );
}

// Teacher / admin: create classes, share the code, see members
function TeacherClasses() {
  const { t } = useLang();
  const list = usePagedQuery(listCourses, { limit: 9 });
  const [form, setForm] = useState({ name: '', subject: '' });
  const [ok, setOk] = useState('');
  const [members, setMembers] = useState(null);

  const create = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return list.setError(t('class.errName'));
    try { await createCourse(form); setForm({ name: '', subject: '' }); setOk(t('class.created')); list.reload(); }
    catch (err) { list.setError(errMsg(err)); }
  };
  const copy = async (code) => { try { await navigator.clipboard.writeText(code); setOk(t('class.copied')); } catch { setOk(code); } };
  const regen = async (c) => {
    if (!window.confirm(t('class.confirmCode'))) return;
    try { await newCourseCode(c._id); list.reload(); } catch (err) { list.setError(errMsg(err)); }
  };
  const remove = async (c) => {
    if (!window.confirm(t('class.confirmDelete', { name: c.name }))) return;
    try { await deleteCourse(c._id); setOk(t('class.deleted')); list.reload(); } catch (err) { list.setError(errMsg(err)); }
  };

  return (
    <>
      <form className="panel mb-4" onSubmit={create}>
        <div className="row g-2 align-items-end">
          <div className="col-md-5"><label className="form-label" htmlFor="cn">{t('class.name')}</label><input id="cn" className="form-control" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('class.namePh')} /></div>
          <div className="col-md-4"><label className="form-label" htmlFor="cs">{t('field.subject')}</label><input id="cs" className="form-control" maxLength={80} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
          <div className="col-md-3 d-grid"><button className="btn btn-primary">{t('class.create')}</button></div>
        </div>
      </form>
      <Alert onClose={() => list.setError('')}>{list.error}</Alert>
      <Alert type="success" onClose={() => setOk('')}>{ok}</Alert>
      {!list.items ? <Spinner /> : list.items.length === 0 ? <EmptyState>{t('class.emptyTeacher')}</EmptyState> : (
        <div className={`row g-3 ${list.loading ? 'is-loading' : ''}`}>
          {list.items.map((c) => (
            <div className="col-md-6 col-lg-4" key={c._id}>
              <div className="panel h-100 d-flex flex-column">
                <h2 className="h6 mb-0">{c.name}</h2>
                <div className="small text-muted mb-2">{c.subject || t('common.noSubject')} · {fmtDate(c.createdAt)}</div>
                <div className="class-code" dir="ltr"><span aria-label={t('class.code')}>{c.joinCode}</span><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => copy(c.joinCode)}>{t('class.copy')}</button></div>
                <div className="small mt-2">{t('class.counts', { members: c.memberCount, lectures: c.lectureCount })}</div>
                <div className="mt-auto pt-3 d-flex flex-wrap gap-2">
                  <button className="btn btn-sm btn-outline-primary" onClick={() => setMembers(c)}>{t('class.viewMembers')}</button>
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => regen(c)}>{t('class.newCode')}</button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => remove(c)}>{t('common.delete')}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />
      {members && <Members course={members} onClose={() => setMembers(null)} />}
    </>
  );
}

// Student: join with a code, leave
function StudentClasses() {
  const { t } = useLang();
  const [classes, setClasses] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const load = () => listJoinedCourses().then(setClasses).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const join = async (e) => {
    e.preventDefault();
    setError(''); setOk('');
    try { const c = await joinCourse(code.trim()); setCode(''); setOk(t('class.joined', { name: c.name })); load(); }
    catch (err) { setError(errMsg(err)); }
  };
  const leave = async (c) => {
    if (!window.confirm(t('class.confirmLeave', { name: c.name }))) return;
    try { await leaveCourse(c._id); load(); } catch (err) { setError(errMsg(err)); }
  };

  return (
    <>
      <form className="panel mb-4" onSubmit={join}>
        <label className="form-label" htmlFor="jc">{t('class.joinLabel')}</label>
        <div className="d-flex gap-2">
          <input id="jc" className="form-control text-uppercase" dir="ltr" maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" autoComplete="off" style={{ maxWidth: 220, letterSpacing: '0.15em' }} />
          <button className="btn btn-primary" disabled={code.trim().length < 4}>{t('class.join')}</button>
        </div>
      </form>
      <Alert onClose={() => setError('')}>{error}</Alert>
      <Alert type="success" onClose={() => setOk('')}>{ok}</Alert>
      {!classes ? <Spinner /> : classes.length === 0 ? <EmptyState>{t('class.emptyStudent')}</EmptyState> : (
        <div className="row g-3">
          {classes.map((c) => (
            <div className="col-md-6 col-lg-4" key={c._id}>
              <div className="panel h-100 d-flex flex-column">
                <h2 className="h6 mb-0">{c.name}</h2>
                <div className="small text-muted mb-3">{c.subject || t('common.noSubject')} · {t('common.by')} {c.owner?.name}</div>
                <div className="mt-auto"><button className="btn btn-sm btn-outline-danger" onClick={() => leave(c)}>{t('class.leave')}</button></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function Classes() {
  const { t } = useLang();
  const { user } = useAuth();
  return (
    <div className="container py-4">
      <h1 className="h3 mb-3">{t('nav.classes')}</h1>
      {CAN_RECORD(user.role) ? <TeacherClasses /> : <StudentClasses />}
    </div>
  );
}
