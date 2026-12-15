import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import usePagedQuery from '../hooks/usePagedQuery.js';
import { getLecture, listLectureCaptions, renameLecture, shareLecture, deleteLecture, downloadTranscript, getLectureSummary } from '../services/lectureService.js';
import { errMsg } from '../utils/errors.js';
import { fmtDate, fmtTime } from '../utils/format.js';
import { downloadBlob, safeFileName } from '../utils/download.js';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { ROUTES } from '../constants/routes.js';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import SignStrip from '../components/SignStrip';
import ReaderToolbar from '../components/ReaderToolbar';
import ReaderCaption from '../components/ReaderCaption';
import useSignDictionary from '../hooks/useSignDictionary.js';
import { saveNote, deleteNote } from '../services/noteService.js';
import { askQuestion } from '../services/questionService.js';
import KeyWords from '../components/KeyWords';
import PracticeQuiz from '../components/PracticeQuiz';
import InsightsPanel from '../components/InsightsPanel';
import ClassPicker from '../components/ClassPicker';
import Modal from '../components/Modal';
import { matchTokens, tokenize } from '../utils/signs';

export default function LectureDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');

  // Reading controls start from the person's saved preferences (Profile page)
  const prefs = user.preferences || {};
  const [size, setSize] = useState(Math.min(64, Math.max(16, prefs.fontSize || 28)));
  const [contrast, setContrast] = useState(prefs.highContrast !== false);
  const [showSigns, setShowSigns] = useState(true);
  const { dict } = useSignDictionary();
  const [focusId, setFocusId] = useState(null);
  // Bookmarks: local changes on top of what the server sent with each caption
  const [noteMap, setNoteMap] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [noteBusy, setNoteBusy] = useState(false);
  const [summary, setSummary] = useState(null);
  const [practice, setPractice] = useState(false);
  const [askId, setAskId] = useState(null);
  const [askDraft, setAskDraft] = useState('');
  const [ok, setOk] = useState('');
  const [courseId, setCourseId] = useState('');

  // Captions are loaded one page at a time and searched on the server
  const fetchCaptions = (params, signal) => listLectureCaptions(id, params, signal);
  const captions = usePagedQuery(fetchCaptions, { defaultSortBy: 'timestamp', defaultOrder: 'asc', limit: 50 });

  useEffect(() => {
    const controller = new AbortController();
    getLecture(id, controller.signal)
      .then((d) => { setData(d); setTitle(d.lecture.title); setCourseId(d.lecture.course?._id || ''); })
      .catch((e) => { if (e.code !== 'ERR_CANCELED') setError(errMsg(e)); });
    getLectureSummary(id, controller.signal).then(setSummary).catch(() => {});
    return () => controller.abort();
  }, [id]);

  const items = captions.items || [];
  const focused = items.find((c) => c._id === focusId) || items[0] || null;
  const signItems = useMemo(() => (focused && showSigns ? matchTokens(tokenize(focused.recognizedText), dict).items : []), [focused, showSigns, dict]);
  const noteOf = (c) => (c._id in noteMap ? noteMap[c._id] : c.note);

  if (error && !data) return <div className="container py-4"><Alert>{error}</Alert><Link to={ROUTES.dashboard}>{t('ld.backMine')}</Link></div>;
  if (!data) return <Spinner />;

  const { lecture, isOwner } = data;
  const isTeacherOrAdmin = ['teacher', 'admin'].includes(user.role);
  // Sharing chain: admin -> teachers -> students. A teacher can publish their own lectures, or ones an admin shared with teachers.
  const canShareStudents = isTeacherOrAdmin && (isOwner || user.role === 'admin' || lecture.sharedWithTeachers);
  const canShareTeachers = user.role === 'admin';
  const canDelete = isOwner || user.role === 'admin';

  const patchLecture = (changes) => setData({ ...data, lecture: { ...lecture, ...changes } });
  const rename = async () => {
    try {
      const l = await renameLecture(id, { title, course: courseId || null });
      patchLecture({ title: l.title, course: l.course ? { _id: l.course._id || l.course, name: l.course.name } : null });
      setEditing(false);
      if (l.course && !l.course.name) getLecture(id).then(setData).catch(() => {});
    } catch (e) { setError(errMsg(e)); }
  };
  const share = async (audience) => {
    try { const l = await shareLecture(id, audience); patchLecture({ isShared: l.isShared, sharedWithTeachers: l.sharedWithTeachers }); } catch (e) { setError(errMsg(e)); }
  };
  const remove = async () => {
    if (!window.confirm(t('ld.confirmDelete'))) return;
    try { await deleteLecture(id); navigate(user.role === 'admin' && !isOwner ? ROUTES.admin.lectures : ROUTES.dashboard); } catch (e) { setError(errMsg(e)); }
  };
  const toggleBookmark = async (c) => {
    setNoteBusy(true);
    try {
      const current = noteOf(c);
      if (current) { await deleteNote(current._id); setNoteMap((m) => ({ ...m, [c._id]: null })); if (editingId === c._id) setEditingId(null); }
      else { const n = await saveNote({ lecture: id, caption: c._id, text: '' }); setNoteMap((m) => ({ ...m, [c._id]: { _id: n._id, text: n.text } })); }
    } catch (e) { setError(errMsg(e)); } finally { setNoteBusy(false); }
  };
  const openEditor = (captionId) => { const c = items.find((x) => x._id === captionId); setDraft(c ? noteOf(c)?.text || '' : ''); setEditingId(captionId); };
  const saveEditor = async (captionId) => {
    setNoteBusy(true);
    try {
      const n = await saveNote({ lecture: id, caption: captionId, text: draft });
      setNoteMap((m) => ({ ...m, [captionId]: { _id: n._id, text: n.text } }));
      setEditingId(null);
    } catch (e) { setError(errMsg(e)); } finally { setNoteBusy(false); }
  };
  const openAsk = (captionId) => { setAskDraft(''); setAskId(captionId); };
  const sendAsk = async () => {
    setNoteBusy(true);
    try { await askQuestion({ lecture: id, caption: askId, text: askDraft }); setAskId(null); setOk(t('rd.askSent')); }
    catch (e) { setError(errMsg(e)); } finally { setNoteBusy(false); }
  };
  const download = async () => {
    try { downloadBlob(await downloadTranscript(id), `${safeFileName(lecture.title, 'lecture')}.txt`); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <div className="container py-4">
      <Link to={isOwner ? ROUTES.dashboard : ROUTES.shared} className="small">{t('ld.back')}</Link>
      <Alert onClose={() => setError('')}>{error}</Alert>
      <Alert type="success" onClose={() => setOk('')}>{ok}</Alert>
      <div className="d-flex flex-wrap justify-content-between gap-2 my-2">
        <div>
          {editing ? (
            <div className="d-flex gap-2">
              <input className="form-control" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label={t('live.fTitle')} />
              {isOwner && <div style={{ minWidth: 180 }}><ClassPicker id="ld-class" value={courseId} onChange={setCourseId} /></div>}
              <button className="btn btn-primary" onClick={rename}>{t('common.save')}</button>
              <button className="btn btn-outline-secondary" onClick={() => { setEditing(false); setTitle(lecture.title); }}>{t('common.cancel')}</button>
            </div>
          ) : (
            <h1 className="h3 mb-1">
              {lecture.title} {lecture.isShared && isTeacherOrAdmin && <span className="badge text-bg-success fs-6 align-middle">{t('ld.sharedStudents')}</span>}{' '}
              {lecture.sharedWithTeachers && isTeacherOrAdmin && <span className="badge text-bg-info fs-6 align-middle">{t('ld.sharedTeachers')}</span>}
            </h1>
          )}
          <div className="text-muted small">
            {lecture.course?.name && <span className="badge text-bg-secondary me-1">{lecture.course.name}</span>}{lecture.subject || t('common.noSubject')} · {t('common.by')} {lecture.user?.name || t('ld.deletedUser')} · {fmtDate(lecture.createdAt)} · {lecture.captionCount} {t('common.captions')} · {lecture.wordCount} {t('common.words')}
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2 align-self-start">
          <button className="btn btn-outline-secondary btn-sm" onClick={download}>{t('ld.download')}</button>
          <button className="btn btn-outline-secondary btn-sm" onClick={() => window.print()}>{t('ld.print')}</button>
          {isOwner && !editing && <button className="btn btn-outline-secondary btn-sm" onClick={() => setEditing(true)}>{t('ld.rename')}</button>}
          {canShareTeachers && <button className={`btn btn-sm ${lecture.sharedWithTeachers ? 'btn-outline-warning' : 'btn-info'}`} onClick={() => share('teachers')}>{lecture.sharedWithTeachers ? t('ld.unshareTeachers') : t('ld.shareTeachers')}</button>}
          {canShareStudents && <button className={`btn btn-sm ${lecture.isShared ? 'btn-outline-warning' : 'btn-success'}`} onClick={() => share('students')}>{lecture.isShared ? t('ld.unshare') : t('ld.share')}</button>}
          {canDelete && <button className="btn btn-outline-danger btn-sm" onClick={remove}>{t('common.delete')}</button>}
        </div>
      </div>

      <div className="my-3"><SearchInput value={captions.q} onChange={captions.setQ} placeholder={t('ld.search')} /></div>
      <Alert onClose={() => captions.setError('')}>{captions.error}</Alert>
      <ReaderToolbar size={size} onSize={setSize} contrast={contrast} onContrast={setContrast} showSigns={showSigns} onShowSigns={setShowSigns} />
      <div className={`caption-box static ${contrast ? '' : 'light'} ${captions.loading ? 'is-loading' : ''}`} style={{ fontSize: `${size}px` }} aria-busy={captions.loading}>
        {captions.items && captions.items.length === 0 && <p className="caption-empty">{t('ld.noMatch')}</p>}
        {items.map((c) => (
          <ReaderCaption
            key={c._id}
            caption={c}
            note={noteOf(c)}
            focused={focused?._id === c._id}
            editing={editingId === c._id}
            draft={draft}
            busy={noteBusy}
            onFocus={setFocusId}
            onBookmark={toggleBookmark}
            onEdit={openEditor}
            onDraft={setDraft}
            onSave={saveEditor}
            onCancel={() => setEditingId(null)}
            canAsk={user.role === 'student'}
            asking={askId === c._id}
            askDraft={askDraft}
            onAsk={openAsk}
            onAskDraft={setAskDraft}
            onAskSend={sendAsk}
            onAskCancel={() => setAskId(null)}
          />
        ))}
      </div>
      {showSigns && items.length > 0 && (
        <div className="reader-signs">
          <SignStrip items={signItems} hint={t('rd.noSigns')} />
        </div>
      )}
      <Pagination pagination={captions.pagination} onChange={captions.setPage} disabled={captions.loading} />
      {summary && <div className="mt-4"><KeyWords summary={summary} dict={dict} onPractice={() => setPractice(true)} /></div>}
      {(isOwner || user.role === 'admin') && isTeacherOrAdmin && <InsightsPanel lectureId={id} />}
      {practice && summary && <Modal title={t('practice.title')} onClose={() => setPractice(false)}><PracticeQuiz keywords={summary.keywords} dict={dict} /></Modal>}
    </div>
  );
}
