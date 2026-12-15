import { useMemo, useState } from 'react';
import { useLang } from '../context/LangContext';
import { matchTokens } from '../utils/signs';

const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ROUNDS = 8;

// "Which word is this sign?" quiz built from the lecture's key words.
export default function PracticeQuiz({ keywords, dict }) {
  const { t } = useLang();
  const [run, setRun] = useState(0);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);

  const rounds = useMemo(() => {
    const all = [...new Set(dict.words.values())].filter((s) => s.category !== 'Alphabet');
    const own = [];
    keywords.forEach((k) => {
      const sign = matchTokens([k.word], dict, { spell: false }).items.find((i) => i.kind === 'sign')?.sign;
      if (sign && !own.some((s) => s._id === sign._id)) own.push(sign);
    });
    return shuffle(own).slice(0, ROUNDS).map((sign) => ({
      sign,
      options: shuffle([sign, ...shuffle(all.filter((s) => s._id !== sign._id)).slice(0, 3)]),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keywords, dict, run]);

  if (!rounds.length) return <p className="text-muted mb-0">{t('practice.none')}</p>;
  if (index >= rounds.length) {
    return (
      <div className="text-center py-3">
        <div className="display-6 mb-1">{score} / {rounds.length}</div>
        <p className="text-muted">{score === rounds.length ? t('practice.perfect') : t('practice.done', { score, total: rounds.length })}</p>
        <button type="button" className="btn btn-primary" onClick={() => { setRun((r) => r + 1); setIndex(0); setPicked(null); setScore(0); }}>{t('practice.again')}</button>
      </div>
    );
  }
  const round = rounds[index];
  const choose = (opt) => { if (picked) return; setPicked(opt); if (opt._id === round.sign._id) setScore((s) => s + 1); };

  return (
    <div>
      <div className="small text-muted mb-2">{t('practice.progress', { n: index + 1, total: rounds.length })}</div>
      <div className="text-center mb-3"><img className="practice-sign" src={round.sign.image} alt={t('practice.which')} width="160" height="160" /></div>
      <p className="text-center fw-semibold">{t('practice.which')}</p>
      <div className="d-grid gap-2" role="group" aria-label={t('practice.which')}>
        {round.options.map((o) => {
          const state = !picked ? '' : o._id === round.sign._id ? 'correct' : picked._id === o._id ? 'wrong' : '';
          return <button key={o._id} type="button" className={`btn btn-outline-secondary practice-opt ${state}`} onClick={() => choose(o)} disabled={!!picked && !state}>{o.word}</button>;
        })}
      </div>
      {picked && (
        <div className="d-flex justify-content-between align-items-center mt-3">
          <span className={picked._id === round.sign._id ? 'text-success' : 'text-danger'}>{picked._id === round.sign._id ? t('practice.right') : t('practice.wrong', { word: round.sign.word })}</span>
          <button type="button" className="btn btn-primary" onClick={() => { setIndex((i) => i + 1); setPicked(null); }} autoFocus>{index + 1 === rounds.length ? t('practice.finish') : t('practice.next')}</button>
        </div>
      )}
    </div>
  );
}
