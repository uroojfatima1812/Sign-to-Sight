import { useState } from 'react';
import { checkPassword } from '../utils/password';
import { useLang } from '../context/LangContext';

// Password input with show/hide, live rules checklist and a strength meter.
// Set `rules={false}` for fields that only need the show/hide button (e.g. login).
export default function PasswordField({ id, label, value, onChange, autoComplete = 'new-password', rules = true, who, className = 'mb-3', hint }) {
  const { t } = useLang();
  const [show, setShow] = useState(false);
  const res = checkPassword(value, who);
  const touched = value.length > 0;

  return (
    <div className={className}>
      <label className="form-label" htmlFor={id}>{label}</label>
      <div className="pw-wrap">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className={`form-control ${rules && touched ? (res.valid ? 'is-valid' : 'is-invalid') : ''}`}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          aria-describedby={rules ? `${id}-rules` : undefined}
          dir="ltr"
        />
        <button type="button" className="pw-toggle" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? t('pw.hide') : t('pw.show')}>
          {show ? t('pw.hide') : t('pw.show')}
        </button>
      </div>
      {hint && <div className="form-text">{hint}</div>}
      {rules && (
        <div id={`${id}-rules`} className="pw-rules" aria-live="polite">
          <div className={`pw-meter s${res.score}`} role="img" aria-label={`${t('pw.strength')}: ${t(`pw.level.${res.score}`)}`}>
            <i /><i /><i /><i />
          </div>
          <div className="small pw-level">{t('pw.strength')}: <strong>{t(`pw.level.${res.score}`)}</strong></div>
          <ul className="list-unstyled small mb-0 mt-1">
            {res.rules.map((r) => (
              <li key={r.key} className={r.ok ? 'ok' : touched ? 'bad' : ''}>
                <span aria-hidden="true">{r.ok ? '✓' : '•'}</span> {t(`pw.rule.${r.key}`)}
              </li>
            ))}
            {res.extra.map((k) => (
              <li key={k} className="bad"><span aria-hidden="true">✕</span> {t(`pw.extra.${k}`)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
