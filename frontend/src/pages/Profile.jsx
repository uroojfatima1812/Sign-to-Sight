import { useState } from 'react';
import { updateProfileRequest, changePasswordRequest } from '../services/authService.js';
import { errMsg } from '../utils/errors.js';
import { SPEECH_LANGS } from '../constants/languages.js';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { checkPassword } from '../utils/password';
import { CAN_RECORD } from '../constants/roles.js';
import RoleBadge from '../components/RoleBadge';
import Alert from '../components/Alert';
import PasswordField from '../components/PasswordField';

export default function Profile() {
  const { user, setUser, replaceToken } = useAuth();
  const { t } = useLang();
  const [form, setForm] = useState({ name: user.name, fontSize: user.preferences.fontSize, highContrast: user.preferences.highContrast, language: user.preferences.language });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [msg, setMsg] = useState({ type: 'success', text: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      setUser(await updateProfileRequest({ name: form.name, preferences: { fontSize: form.fontSize, highContrast: form.highContrast, language: form.language } }));
      setMsg({ type: 'success', text: t('profile.updated') });
    } catch (err) { setMsg({ type: 'danger', text: errMsg(err) }); }
  };
  const savePassword = async (e) => {
    e.preventDefault();
    if (!pw.currentPassword) return setMsg({ type: 'danger', text: t('profile.errCurrent') });
    if (!checkPassword(pw.newPassword, user).valid) return setMsg({ type: 'danger', text: t('profile.errWeak') });
    if (pw.newPassword !== pw.confirm) return setMsg({ type: 'danger', text: t('register.errMatch') });
    try {
      const { token } = await changePasswordRequest(pw.currentPassword, pw.newPassword);
      replaceToken(token); // the server signed out older sessions; keep this device signed in
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      setMsg({ type: 'success', text: t('profile.pwChanged') });
    } catch (err) { setMsg({ type: 'danger', text: errMsg(err) }); }
  };

  return (
    <div className="container py-4" style={{ maxWidth: 760 }}>
      <h1 className="h3 mb-1">{t('profile.title')}</h1>
      <p className="text-muted" dir="auto">{user.email} <RoleBadge role={user.role} /></p>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>{msg.text}</Alert>

      <form className="panel mb-4" onSubmit={saveProfile}>
        <h2 className="h6">{t('profile.details')}</h2>
        <label className="form-label" htmlFor="pn">{t('field.name')}</label>
        <input id="pn" className="form-control mb-3" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        {CAN_RECORD(user.role) && (
          <>
        <label className="form-label" htmlFor="pl">{t('profile.defaultLang')}</label>
        <select id="pl" className="form-select mb-3" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
          {SPEECH_LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
          </>
        )}
        <label className="form-label" htmlFor="pf">{t('profile.defaultSize', { n: form.fontSize })}</label>
        <input id="pf" type="range" min="16" max="72" className="form-range mb-2" value={form.fontSize} onChange={(e) => setForm({ ...form, fontSize: +e.target.value })} />
        <div className="form-check form-switch mb-3">
          <input id="ph" className="form-check-input" type="checkbox" checked={form.highContrast} onChange={(e) => setForm({ ...form, highContrast: e.target.checked })} />
          <label className="form-check-label" htmlFor="ph">{t('profile.highContrast')}</label>
        </div>
        <button className="btn btn-primary">{t('common.saveChanges')}</button>
      </form>

      {user.authProvider === 'google' ? (
        <div className="panel"><h2 className="h6">{t('profile.changePw')}</h2><p className="text-muted mb-0">{t('profile.googleNoPw')}</p></div>
      ) : (
      <form className="panel" onSubmit={savePassword}>
        <h2 className="h6">{t('profile.changePw')}</h2>
        <PasswordField id="cp" label={t('profile.currentPw')} value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" rules={false} />
        <PasswordField id="np" label={t('profile.newPw')} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} who={user} />
        <PasswordField id="cn" label={t('field.confirm')} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} rules={false} />
        <button className="btn btn-outline-primary">{t('profile.updatePw')}</button>
      </form>
      )}
    </div>
  );
}
