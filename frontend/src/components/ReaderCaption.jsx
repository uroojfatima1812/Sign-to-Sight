import { useLang } from '../context/LangContext';
import { fmtTime } from '../utils/format.js';

// One caption in the lecture reader: click it to see its signs.
export default function ReaderCaption({ caption, focused, onFocus }) {
  return (
    <div
      className={`caption-item reader-row ${focused ? 'focused' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={focused}
      onClick={() => onFocus(caption._id)}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onFocus(caption._id); } }}
    >
      <span className="caption-time">{fmtTime(caption.timestamp)}</span>
      <div className="flex-grow-1">
        <div dir="auto">{caption.recognizedText}</div>
        {caption.translation && <div className="caption-translation" dir="auto">{caption.translation}</div>}
      </div>
    </div>
  );
}
