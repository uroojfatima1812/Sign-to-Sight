import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { errMsg } from '../utils/errors.js';
import { checkPassword, firstProblem } from '../utils/password';
import Alert from '../components/Alert';
import Waveform from '../components/Waveform';
import PasswordField from '../components/PasswordField';
import RoleBadge from '../components/RoleBadge';
import GoogleButton from '../components/GoogleButton';
import useAuthConfig from '../hooks/useAuthConfig';
import { homeFor } from '../constants/roles.js';
import { ROUTES } from '../constants/routes.js';

const SELF_SERVE_ROLES = ['student', 'teacher']; // admins are created by other admins only

export default function Register() {
  const { register } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const cfg = useAuthConfig();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'student', inviteCode: '' });
  const needCode = form.role === 'teacher' && !!cfg?.teacherCodeRequired;
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const mismatch = form.confirm.length > 0 && form.password !== form.confirm;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError(t('register.errName'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) return setError(t('register.errEmail'));
    const problem = firstProblem(form.password, form);
    if (problem) return setError(t(checkPassword(form.password, form).rules.some((r) => r.key === problem) ? `pw.rule.${problem}` : `pw.extra.${problem}`));
    if (form.password !== form.confirm) return setError(t('register.errMatch'));
    if (needCode && !form.inviteCode.trim()) return setError(t('register.errCode'));
    setBusy(true);
    try {
      const user = await register({ name: form.name, email: form.email, password: form.password, role: form.role, inviteCode: form.inviteCode });
      navigate(homeFor(user.role), { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="auth-split">
        <div className="auth-art">
          <Waveform active bars={36} height={80} />
          <div>
            <h2>{t('register.art1')} <span className="grad-text">{t('register.art2')}</span></h2>
            <p className="text-muted mb-0">{t('register.art3')}</p>
          </div>
        </div>
        <div className="auth-form">
          <h1 className="h3 mb-1">{t('register.title')}</h1>
          <p className="text-muted">{t('register.sub')}</p>
          <Alert onClose={() => setError('')}>{error}</Alert>
          {/* Google creates the account with the role chosen below (students by default) */}
          <GoogleButton role={form.role} inviteCode={form.inviteCode} onError={setError} />
          <div className="or-divider"><span>{t('google.or')}</span></div>
          <form onSubmit={submit} noValidate>
            <label className="form-label" htmlFor="name">{t('field.fullName')}</label>
            <input id="name" className="form-control mb-3" value={form.name} onChange={set('name')} autoComplete="name" />
            <label className="form-label" htmlFor="email">{t('field.email')}</label>
            <input id="email" type="email" dir="ltr" className="form-control mb-3" value={form.email} onChange={set('email')} autoComplete="email" />

            <fieldset className="mb-3">
              <legend className="form-label fs-6">{t('register.iAm')}</legend>
              <div className="role-choice">
                {SELF_SERVE_ROLES.map((r) => (
                  <label key={r} className={`role-option ro-${r} ${form.role === r ? 'on' : ''}`}>
                    <input type="radio" name="role" value={r} checked={form.role === r} onChange={set('role')} />
                    <RoleBadge role={r} />
                    <span className="small">{t(`role.${r}.tag`)}</span>
                  </label>
                ))}
              </div>
              {needCode && (
                <div className="mt-2">
                  <label className="form-label small" htmlFor="invite">{t('register.inviteCode')}</label>
                  <input id="invite" dir="ltr" className="form-control" value={form.inviteCode} onChange={set('inviteCode')} autoComplete="off" />
                  <div className="form-text">{t('register.inviteHint')}</div>
                </div>
              )}
            </fieldset>

            <PasswordField id="password" label={t('field.password')} value={form.password} onChange={set('password')} who={form} />
            <div className="mb-3">
              <label className="form-label" htmlFor="confirm">{t('field.confirm')}</label>
              <input id="confirm" type="password" dir="ltr" className={`form-control ${form.confirm ? (mismatch ? 'is-invalid' : 'is-valid') : ''}`} value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
              {mismatch && <div className="invalid-feedback d-block">{t('register.errMatch')}</div>}
            </div>
            <button className="btn btn-primary w-100 btn-lg" disabled={busy}>{busy ? t('register.busy') : t('register.submit')}</button>
          </form>
          <p className="mt-3 mb-0 small">{t('register.have')} <Link to={ROUTES.login}>{t('nav.login')}</Link></p>
        </div>
      </div>
    </div>
  );
}
