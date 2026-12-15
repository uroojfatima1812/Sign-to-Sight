import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { errMsg } from '../utils/errors.js';
import { homeFor } from '../constants/roles.js';
import { ROUTES } from '../constants/routes.js';
import Alert from '../components/Alert';
import Waveform from '../components/Waveform';
import PasswordField from '../components/PasswordField';
import GoogleButton from '../components/GoogleButton';

export default function Login() {
  const { login, sessionExpired } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) return setError(t('login.required'));
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      navigate(location.state?.from || homeFor(user.role), { replace: true });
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
            <h2>{t('login.art1')} <span className="grad-text">{t('login.art2')}</span></h2>
            <p className="text-muted mb-0">{t('login.art3')}</p>
          </div>
        </div>
        <div className="auth-form">
          <h1 className="h3 mb-1">{t('login.title')}</h1>
          <p className="text-muted">{t('login.sub')}</p>
          <Alert type="warning">{sessionExpired && !error ? t('session.expired') : ''}</Alert>
          <Alert onClose={() => setError('')}>{error}</Alert>
          <GoogleButton onError={setError} />
          <div className="or-divider"><span>{t('google.or')}</span></div>
          <form onSubmit={submit} noValidate>
            <label className="form-label" htmlFor="email">{t('field.email')}</label>
            <input id="email" type="email" dir="ltr" className="form-control mb-3" value={form.email} onChange={set('email')} autoComplete="email" />
            <PasswordField id="password" label={t('field.password')} value={form.password} onChange={set('password')} autoComplete="current-password" rules={false} className="mb-4" />
            <button className="btn btn-primary w-100 btn-lg" disabled={busy}>{busy ? t('login.busy') : t('login.submit')}</button>
          </form>
          <p className="mt-3 mb-0 small text-muted">{t('login.googleNew')}</p>
          <p className="mt-2 mb-0 small">{t('login.new')} <Link to={ROUTES.register}>{t('login.create')}</Link></p>
        </div>
      </div>
    </div>
  );
}
