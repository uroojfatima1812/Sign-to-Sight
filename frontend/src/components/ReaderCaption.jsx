import { useLang } from '../context/LangContext';
import { fmtTime } from '../utils/format.js';

// One caption in the lecture reader: click to see its signs, bookmark it, add a private note.
export default function ReaderCaption({ caption, note, focused, editing, draft, onFocus, onBookmark, onEdit, onDraft, onSave, onCancel, busy, canAsk, asking, askDraft, onAsk, onAskDraft, onAskSend, onAskCancel }) {
  const { t } = useLang();
  const bookmarked = !!note;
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
        {bookmarked && note.text && !editing && <div className="note-text" dir="auto">{note.text}</div>}
        {bookmarked && !editing && (
          <button type="button" className="btn btn-link btn-sm p-0 note-link" onClick={(e) => { e.stopPropagation(); onEdit(caption._id); }}>
            {note.text ? t('rd.editNote') : t('rd.addNote')}
          </button>
        )}
        {asking && (
          <div className="note-box" onClick={(e) => e.stopPropagation()}>
            <label className="form-label small" htmlFor={`aq-${caption._id}`}>{t('rd.askLabel')}</label>
            <textarea id={`aq-${caption._id}`} className="form-control form-control-sm" rows="2" maxLength={500} value={askDraft} onChange={(e) => onAskDraft(e.target.value)} placeholder={t('rd.askPh')} autoFocus />
            <div className="d-flex gap-2 mt-2">
              <button type="button" className="btn btn-sm btn-primary" onClick={onAskSend} disabled={busy || askDraft.trim().length < 3}>{t('rd.askSend')}</button>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onAskCancel}>{t('common.cancel')}</button>
            </div>
          </div>
        )}
        {editing && (
          <div className="note-box" onClick={(e) => e.stopPropagation()}>
            <label className="form-label small" htmlFor={`nt-${caption._id}`}>{t('rd.noteLabel')}</label>
            <textarea id={`nt-${caption._id}`} className="form-control form-control-sm" rows="2" maxLength={1000} value={draft} onChange={(e) => onDraft(e.target.value)} placeholder={t('rd.notePh')} autoFocus />
            <div className="d-flex gap-2 mt-2">
              <button type="button" className="btn btn-sm btn-primary" onClick={() => onSave(caption._id)} disabled={busy}>{t('rd.saveNote')}</button>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onCancel}>{t('common.cancel')}</button>
            </div>
          </div>
        )}
      </div>
      {canAsk && (
        <button type="button" className="bm-btn ask-btn" onClick={(e) => { e.stopPropagation(); onAsk(caption._id); }} aria-label={t('rd.ask')} title={t('rd.ask')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
        </button>
      )}
      <button
        type="button"
        className={`bm-btn ${bookmarked ? 'on' : ''}`}
        onClick={(e) => { e.stopPropagation(); onBookmark(caption); }}
        aria-pressed={bookmarked}
        aria-label={bookmarked ? t('rd.removeBookmark') : t('rd.bookmark')}
        title={bookmarked ? t('rd.removeBookmark') : t('rd.bookmark')}
        disabled={busy}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill={bookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>
      </button>
    </div>
  );
}
