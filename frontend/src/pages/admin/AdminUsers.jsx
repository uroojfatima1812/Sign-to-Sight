import { useState } from 'react';
import usePagedQuery from '../../hooks/usePagedQuery.js';
import { listUsers, createUser, updateUser, deleteUser } from '../../services/adminService.js';
import { errMsg } from '../../utils/errors.js';
import { fmtDate } from '../../utils/format.js';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LangContext';
import { checkPassword } from '../../utils/password';
import PasswordField from '../../components/PasswordField';
import RoleBadge from '../../components/RoleBadge';
import Alert from '../../components/Alert';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import SearchInput from '../../components/SearchInput';
import SortableTh from '../../components/SortableTh';
import Spinner from '../../components/Spinner';

const blank = { name: '', email: '', password: '', role: 'student', status: 'active' };

export default function AdminUsers() {
  const { user: me } = useAuth();
  const { t } = useLang();
  const list = usePagedQuery(listUsers, { limit: 8 });
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [form, setForm] = useState(null); // null = closed; object = open
  const [formErr, setFormErr] = useState('');

  const save = async (e) => {
    e.preventDefault();
    setFormErr('');
    if (form.name.trim().length < 2) return setFormErr(t('register.errName'));
    // New users need a password; when editing, an empty field means "keep the current one"
    if ((!form._id || form.password) && !checkPassword(form.password, form).valid) return setFormErr(t('profile.errWeak'));
    try {
      if (form._id) {
        const body = { name: form.name, role: form.role, status: form.status };
        if (form.password) body.password = form.password;
        await updateUser(form._id, body);
        setOk(t('au.updated'));
      } else {
        await createUser(form);
        setOk(t('au.created'));
      }
      setForm(null);
      list.reload();
    } catch (err) { setFormErr(errMsg(err)); }
  };

  const toggleBlock = async (u) => {
    try {
      await updateUser(u._id, { status: u.status === 'active' ? 'blocked' : 'active' });
      setOk(t('au.statusNow', { name: u.name, status: t(u.status === 'active' ? 'au.blocked' : 'au.active') }));
      list.reload();
    } catch (err) { setError(errMsg(err)); }
  };

  const remove = async (u) => {
    if (!window.confirm(t('au.confirmDelete', { name: u.name }))) return;
    try { await deleteUser(u._id); setOk(t('au.deleted')); list.reload(); }
    catch (err) { setError(errMsg(err)); }
  };

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 m-0">{t('admin.nav.users')}</h1>
        <button className="btn btn-primary" onClick={() => { setFormErr(''); setForm({ ...blank }); }}>{t('au.add')}</button>
      </div>
      <Alert onClose={() => { setError(''); list.setError(''); }}>{error || list.error}</Alert>
      <Alert type="success" onClose={() => setOk('')}>{ok}</Alert>

      <div className="d-flex flex-wrap gap-2 mb-3">
        <SearchInput value={list.q} onChange={list.setQ} placeholder={t('au.search')} />
        <select className="form-select" style={{ maxWidth: 160 }} value={list.filters.role || ''} onChange={(e) => list.setFilter('role', e.target.value)} aria-label={t('au.filterRole')}>
          <option value="">{t('au.allRoles')}</option><option value="student">{t('role.student.plural')}</option><option value="teacher">{t('role.teacher.plural')}</option><option value="admin">{t('role.admin.plural')}</option>
        </select>
        <select className="form-select" style={{ maxWidth: 160 }} value={list.filters.status || ''} onChange={(e) => list.setFilter('status', e.target.value)} aria-label={t('au.filterStatus')}>
          <option value="">{t('au.anyStatus')}</option><option value="active">{t('au.active')}</option><option value="blocked">{t('au.blocked')}</option>
        </select>
      </div>

      {!list.items ? <Spinner /> : (
        <div className={`panel p-0 ${list.loading ? 'is-loading' : ''}`}>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead><tr><SortableTh field="name" list={list}>{t('field.name')}</SortableTh><SortableTh field="email" list={list}>{t('field.email')}</SortableTh><SortableTh field="role" list={list}>{t('au.role')}</SortableTh><SortableTh field="status" list={list}>{t('au.status')}</SortableTh><SortableTh field="lastLogin" list={list}>{t('au.lastLogin')}</SortableTh><th className="text-end">{t('au.actions')}</th></tr></thead>
              <tbody>
                {list.items.length === 0 && <tr><td colSpan="6" className="text-center text-muted py-4">{t('au.none')}</td></tr>}
                {list.items.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}{u._id === me._id && <span className="text-muted small"> {t('au.you')}</span>}</td>
                    <td>{u.email}</td>
                    <td><RoleBadge role={u.role} size="sm" /></td>
                    <td><span className={`badge text-bg-${u.status === 'active' ? 'success' : 'danger'}`}>{t(`au.${u.status}`)}</span></td>
                    <td className="small text-muted">{fmtDate(u.lastLogin)}</td>
                    <td className="text-end text-nowrap">
                      <button className="btn btn-sm btn-outline-primary me-1" onClick={() => { setFormErr(''); setForm({ ...u, password: '' }); }}>{t('au.edit')}</button>
                      <button className="btn btn-sm btn-outline-warning me-1" disabled={u._id === me._id} onClick={() => toggleBlock(u)}>{u.status === 'active' ? t('au.block') : t('au.unblock')}</button>
                      <button className="btn btn-sm btn-outline-danger" disabled={u._id === me._id} onClick={() => remove(u)}>{t('common.delete')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />

      {form && (
        <Modal title={form._id ? t('au.editUser') : t('au.add')} onClose={() => setForm(null)}>
          <Alert>{formErr}</Alert>
          <form onSubmit={save}>
            <label className="form-label" htmlFor="un">{t('field.name')}</label>
            <input id="un" className="form-control mb-3" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label className="form-label" htmlFor="ue">{t('field.email')}</label>
            <input id="ue" type="email" className="form-control mb-3" value={form.email} disabled={!!form._id} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <div className="row">
              <div className="col-6">
                <label className="form-label" htmlFor="ur">{t('au.role')}</label>
                <select id="ur" className="form-select mb-3" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="student">{t('role.student')}</option><option value="teacher">{t('role.teacher')}</option><option value="admin">{t('role.admin')}</option>
                </select>
              </div>
              {form._id && (
                <div className="col-6">
                  <label className="form-label" htmlFor="us">{t('au.status')}</label>
                  <select id="us" className="form-select mb-3" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="active">{t('au.active')}</option><option value="blocked">{t('au.blocked')}</option>
                  </select>
                </div>
              )}
            </div>
            <PasswordField id="up" label={form._id ? t('au.newPw') : t('field.password')} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} who={form} />
            <button className="btn btn-primary">{form._id ? t('common.saveChanges') : t('au.create')}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
