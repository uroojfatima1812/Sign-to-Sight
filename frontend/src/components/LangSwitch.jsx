import { useLang } from '../context/LangContext';

// Small English / اردو toggle shown in the navbar
export default function LangSwitch() {
  const { lang, setLang, meta, t } = useLang();
  return (
    <div className="lang-switch" role="group" aria-label={t('lang.switch')}>
      {Object.entries(meta).map(([code, m]) => (
        <button
          key={code}
          type="button"
          lang={code}
          className={lang === code ? 'on' : ''}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
        >
          {m.short}
        </button>
      ))}
    </div>
  );
}
