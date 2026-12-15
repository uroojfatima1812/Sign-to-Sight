import { useEffect, useState } from 'react';
import { getLectureAnalytics } from '../services/lectureService.js';
import { useLang } from '../context/LangContext';

// For the lecture's teacher: who read it and what students bookmarked or asked.
export default function InsightsPanel({ lectureId }) {
  const { t } = useLang();
  const [data, setData] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    getLectureAnalytics(lectureId, controller.signal).then(setData).catch(() => {});
    return () => controller.abort();
  }, [lectureId]);
  if (!data) return null;
  const stats = [
    [data.readers, t('ins.readers')],
    [data.bookmarks, t('ins.bookmarks')],
    [data.questions.open, t('ins.open')],
    [data.questions.answered, t('ins.answered')],
  ];
  return (
    <section className="panel mb-3 no-print" aria-labelledby="ins-title">
      <h2 className="h6" id="ins-title">{t('ins.title')}</h2>
      <div className="row g-2 text-center">
        {stats.map(([n, label]) => <div className="col-6 col-md-3" key={label}><div className="h4 mb-0">{n}</div><div className="small text-muted">{label}</div></div>)}
      </div>
      {data.topCaptions.length > 0 && (
        <>
          <h3 className="h6 mt-3">{t('ins.top')}</h3>
          <ol className="mb-0 ps-3">{data.topCaptions.map((c) => <li key={c._id} dir="auto">{c.text} <small className="text-muted">({c.bookmarks})</small></li>)}</ol>
        </>
      )}
    </section>
  );
}
