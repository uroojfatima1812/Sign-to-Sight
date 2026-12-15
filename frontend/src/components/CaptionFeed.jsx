import { useLang } from '../context/LangContext';
import { fmtTime } from '../utils/format.js';

// Scrolling caption list used by the live pages
export default function CaptionFeed({ captions, interim, listening, fontSize, contrast, boxRef, emptyIdle, emptyLive }) {
  const { t } = useLang();
  return (
    <div ref={boxRef} className={`caption-box ${contrast ? '' : 'light'}`} style={{ fontSize: `${fontSize}px` }} aria-live="polite" aria-label={t('caption.aria')}>
      {captions.length === 0 && !interim && <p className="caption-empty">{listening ? emptyLive : emptyIdle}</p>}
      {captions.map((c) => (
        <div key={c.id} className="caption-item">
          <span className="caption-time">{fmtTime(c.time)}</span>
          <div>
            <div dir="auto">{c.text}</div>
            {c.translation && <div className="caption-translation" dir="auto">{c.translation}</div>}
          </div>
        </div>
      ))}
      {interim && <div className="caption-item interim"><span className="caption-time">{t('caption.now')}</span><div dir="auto">{interim}</div></div>}
    </div>
  );
}
