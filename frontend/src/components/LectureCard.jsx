import { Link } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { fmtDate } from '../utils/format.js';
import { ROUTES } from '../constants/routes.js';

// One lecture in a grid (manual 5.1: the same card is used by "My lectures" and "Shared lectures").
//   showOwner: show "by <teacher>"   badges: show shared badges   onDelete: adds a Delete button   readLabelKey: text of the open button
export default function LectureCard({ lecture, showOwner = false, badges = false, onDelete, readLabelKey = 'common.open' }) {
  const { t } = useLang();
  const l = lecture;
  return (
    <div className="panel lift h-100 d-flex flex-column">
      <div className="d-flex justify-content-between gap-2">
        <h2 className="h6 mb-1"><Link to={ROUTES.lecture(l._id)} className="stretched-link-text">{l.title}</Link>{l.isNew && <span className="badge text-bg-warning ms-2 align-middle">{t('common.new')}</span>}</h2>
        {badges && (
          <span className="d-flex flex-column gap-1 align-items-end">
            {l.isShared && <span className="badge text-bg-success">{t('ld.sharedStudents')}</span>}
            {l.sharedWithTeachers && <span className="badge text-bg-info">{t('ld.sharedTeachers')}</span>}
          </span>
        )}
      </div>
      <div className="small text-muted">{l.course?.name && <span className="badge text-bg-secondary me-1">{l.course.name}</span>}{l.subject || t('common.noSubject')}{showOwner && ` · ${t('common.by')} ${l.user?.name || t('ld.deletedUser')}`}</div>
      <div className="small text-muted mb-3">{fmtDate(l.createdAt)} · {l.captionCount} {t('common.captions')} · {l.wordCount} {t('common.words')}</div>
      <div className="mt-auto d-flex gap-2">
        <Link to={ROUTES.lecture(l._id)} className="btn btn-sm btn-outline-primary">{t(readLabelKey)}</Link>
        {onDelete && <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(l)}>{t('common.delete')}</button>}
      </div>
    </div>
  );
}
