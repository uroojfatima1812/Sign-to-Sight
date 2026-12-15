import { useLang } from '../context/LangContext';

// Renders sign cards (whole-word signs and fingerspelled words).
// Images come from the API as normal cacheable files. They are lazy loaded, decoded off the main thread,
// and have explicit width/height so the strip never jumps (manual 4.3).
export default function SignStrip({ items, hint }) {
  const { t } = useLang();
  return (
    <div className="sign-strip" aria-label={t('sign.aria')} aria-live="polite">
      {items.length === 0 ? (
        <span className="text-muted small px-1">{hint || t('sign.hint')}</span>
      ) : (
        items.map((it) =>
          it.kind === 'sign' ? (
            <figure className="sign-tile" key={`${it.index}-${it.word}`}>
              <img src={it.sign.image} alt={t('sign.alt', { word: it.word })} width="100" height="100" loading="lazy" decoding="async" />
              <figcaption>{it.word}</figcaption>
            </figure>
          ) : (
            <figure className="sign-tile spell" key={`${it.index}-${it.word}`}>
              <div className="spell-row">
                {it.letters.map((l, i) => <img key={i} src={l.image} alt={l.word} width="52" height="52" loading="lazy" decoding="async" />)}
              </div>
              <figcaption>{t('sign.spelled', { word: it.word })}</figcaption>
            </figure>
          )
        )
      )}
    </div>
  );
}
