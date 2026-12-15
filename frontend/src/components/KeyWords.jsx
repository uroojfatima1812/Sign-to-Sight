import { useMemo } from 'react';
import { useLang } from '../context/LangContext';
import { matchTokens } from '../utils/signs';

// The words a lecture repeats most, with their sign cards, plus the main points.
export default function KeyWords({ summary, dict, onPractice }) {
  const { t } = useLang();
  const words = useMemo(() => summary.keywords.map((k) => {
    const hit = matchTokens([k.word], dict, { spell: false }).items.find((i) => i.kind === 'sign');
    return { ...k, sign: hit?.sign || null };
  }), [summary, dict]);
  if (!words.length) return null;
  const withSign = words.filter((w) => w.sign).length;

  return (
    <section className="panel mb-3" aria-labelledby="kw-title">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h2 className="h6 m-0" id="kw-title">{t('kw.title')}</h2>
        {withSign > 0 && <button type="button" className="btn btn-sm btn-primary" onClick={onPractice}>{t('kw.practice')}</button>}
      </div>
      <div className="kw-grid">
        {words.map((w) => (
          <div className={`kw ${w.sign ? 'has-sign' : ''}`} key={w.word}>
            {w.sign && <img src={w.sign.image} alt={t('sign.alt', { word: w.word })} width="48" height="48" loading="lazy" decoding="async" />}
            <span>{w.word}</span><small>×{w.count}</small>
          </div>
        ))}
      </div>
      {summary.highlights.length > 0 && (
        <>
          <h3 className="h6 mt-3">{t('kw.points')}</h3>
          <ul className="mb-0 ps-3">{summary.highlights.map((h) => <li key={h} dir="auto">{h}</li>)}</ul>
        </>
      )}
    </section>
  );
}
