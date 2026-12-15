import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useSpeechRecognition from '../hooks/useSpeechRecognition';
import useSignDictionary from '../hooks/useSignDictionary';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import RoleBadge from '../components/RoleBadge';
import { createLecture } from '../services/lectureService.js';
import { translateText } from '../services/translateService.js';
import { errMsg } from '../utils/errors.js';
import { downloadText } from '../utils/download.js';
import { fmtTime } from '../utils/format.js';
import { SPEECH_LANGS, TRANSLATE_TO } from '../constants/languages.js';
import { ROUTES } from '../constants/routes.js';
import { matchText } from '../utils/signs';
import Alert from '../components/Alert';
import Modal from '../components/Modal';
import ClassPicker from '../components/ClassPicker';
import Waveform from '../components/Waveform';
import SignStrip from '../components/SignStrip';
import CaptionFeed from '../components/CaptionFeed';
import Icon from '../components/Icon';

export default function LiveCaptions() {
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const prefs = user?.preferences;
  const { dict, dictRef, report } = useSignDictionary();

  const [captions, setCaptions] = useState([]);
  const [lang, setLang] = useState(prefs?.language || 'en-US');
  const [translateTo, setTranslateTo] = useState('');
  const [fontSize, setFontSize] = useState(prefs?.fontSize || 30);
  const [contrast, setContrast] = useState(prefs?.highContrast ?? true);
  const [showSigns, setShowSigns] = useState(true);
  const [spell, setSpell] = useState(true);
  const [notice, setNotice] = useState('');
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveForm, setSaveForm] = useState({ title: '', subject: '', course: '' });
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const boxRef = useRef(null);
  const stageRef = useRef(null);
  const idRef = useRef(0);
  const translateRef = useRef(translateTo);
  const langRef = useRef(lang);
  translateRef.current = translateTo;
  langRef.current = lang;

  const handleFinal = (text) => {
    const id = ++idRef.current;
    setCaptions((c) => [...c, { id, text, time: new Date().toISOString(), translation: '' }]);
    report(matchText(text, dictRef.current, { spell: false }).missing);
    const target = translateRef.current;
    if (target) {
      translateText(text, langRef.current, target)
        .then((translation) => setCaptions((c) => c.map((x) => (x.id === id ? { ...x, translation } : x))))
        .catch(() => {});
    }
  };

  const { supported, listening, interim, error, setError, start, stop } = useSpeechRecognition({ lang, onFinal: handleFinal });

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [captions, interim]);

  // Cards for the sentence being spoken now, or the most recent sentences
  const activeItems = useMemo(() => {
    const text = interim || captions.slice(-2).map((c) => c.text).join(' ');
    return matchText(text, dict, { spell }).items.slice(-7);
  }, [interim, captions, dict, spell]);

  const allText = captions.map((c) => c.text).join('\n');
  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(''), 2500); };

  const copy = async () => {
    try { await navigator.clipboard.writeText(allText); flash(t('live.copied')); }
    catch { flash(t('live.copyFail')); }
  };
  const download = () => downloadText(
    captions.map((c) => `[${fmtTime(c.time)}] ${c.text}${c.translation ? `\n   -> ${c.translation}` : ''}`).join('\n'),
    `captions-${new Date().toISOString().slice(0, 10)}.txt`
  );
  const clear = () => { if (captions.length && window.confirm(t('live.confirmClear'))) setCaptions([]); };
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : stageRef.current?.requestFullscreen?.());

  const save = async (e) => {
    e.preventDefault();
    setSaveError('');
    if (!saveForm.title.trim()) return setSaveError(t('live.errTitle'));
    setSaving(true);
    try {
      const lecture = await createLecture({ ...saveForm, course: saveForm.course || null, language: lang, captions });
      navigate(ROUTES.lecture(lecture._id));
    } catch (err) { setSaveError(errMsg(err)); }
    finally { setSaving(false); }
  };

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
        <div>
          <h1 className="h2 mb-1">{t('nav.live')} <RoleBadge role={user.role} /></h1>
        </div>
        <span className={`status-pill ${listening ? 'on' : ''}`} role="status"><i /> {listening ? t('live.listening') : t('live.micOff')}</span>
      </div>

      {!supported && <Alert type="warning">{t('live.unsupported')}</Alert>}
      <Alert onClose={() => setError('')}>{error}</Alert>
      <Alert type="success">{notice}</Alert>

      <div className="row g-3">
        <div className="col-lg-9">
          <div ref={stageRef} className={`stage ${listening ? 'live' : ''}`}>
            <div className="panel py-2 mb-2 d-flex align-items-center gap-3">
              <Waveform active={listening} bars={48} height={44} />
            </div>
            <CaptionFeed captions={captions} interim={interim} listening={listening} fontSize={fontSize} contrast={contrast} boxRef={boxRef}
              emptyIdle={t('live.emptyIdle')} emptyLive={t('live.emptyLive')} />
            {showSigns && <SignStrip items={activeItems} />}
          </div>

          <div className="d-flex flex-wrap gap-2 mt-3">
            {!listening ? (
              <button className="btn btn-success btn-lg" onClick={start} disabled={!supported}><Icon name="mic" size={18} /> {t('live.start')}</button>
            ) : (
              <button className="btn btn-danger btn-lg" onClick={stop}>{t('live.stop')}</button>
            )}
            <button className="btn btn-outline-secondary btn-lg" onClick={clear} disabled={!captions.length}>{t('live.clear')}</button>
            <button className="btn btn-outline-secondary btn-lg" onClick={copy} disabled={!captions.length}>{t('live.copy')}</button>
            <button className="btn btn-outline-secondary btn-lg" onClick={download} disabled={!captions.length}>{t('live.download')}</button>
            <button className="btn btn-outline-secondary btn-lg" onClick={fullscreen} title={t('live.fullscreen')} aria-label={t('live.fullscreen')}><Icon name="maximize" size={18} /></button>
            <button className="btn btn-primary btn-lg ms-lg-auto" onClick={() => { if (listening) stop(); setSaveOpen(true); }} disabled={!captions.length}>{t('live.save')}</button>
          </div>
        </div>

        <div className="col-lg-3">
          <div className="panel">
            <h2 className="h6 mb-3">{t('live.settings')}</h2>
            <label className="form-label small" htmlFor="lang">{t('live.speakerLang')}</label>
            <select id="lang" className="form-select form-select-sm mb-3" value={lang} onChange={(e) => setLang(e.target.value)} disabled={listening}>
              {SPEECH_LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
            <label className="form-label small" htmlFor="tr">{t('live.translateTo')}</label>
            <select id="tr" className="form-select form-select-sm mb-3" value={translateTo} onChange={(e) => setTranslateTo(e.target.value)}>
              {TRANSLATE_TO.map((l) => <option key={l.code} value={l.code}>{l.code ? l.label : t('live.noTranslation')}</option>)}
            </select>
            <label className="form-label small" htmlFor="fs">{t('live.textSize', { n: fontSize })}</label>
            <input id="fs" type="range" min="16" max="72" className="form-range mb-2" value={fontSize} onChange={(e) => setFontSize(+e.target.value)} />
            <div className="form-check form-switch mb-2">
              <input id="hc" className="form-check-input" type="checkbox" checked={contrast} onChange={(e) => setContrast(e.target.checked)} />
              <label className="form-check-label small" htmlFor="hc">{t('live.darkBox')}</label>
            </div>
            <div className="form-check form-switch mb-2">
              <input id="sg" className="form-check-input" type="checkbox" checked={showSigns} onChange={(e) => setShowSigns(e.target.checked)} />
              <label className="form-check-label small" htmlFor="sg">{t('live.showSigns')}</label>
            </div>
            <div className="form-check form-switch">
              <input id="sp" className="form-check-input" type="checkbox" checked={spell} onChange={(e) => setSpell(e.target.checked)} disabled={!showSigns} />
              <label className="form-check-label small" htmlFor="sp">{t('live.spell')}</label>
            </div>
          </div>
          <p className="small text-muted mt-3">
            {t('live.privacy')}
          </p>
          <Link to={ROUTES.video} className="small">{t('live.videoLink')}</Link>
        </div>
      </div>

      {saveOpen && (
        <Modal title={t('live.saveTitle')} onClose={() => setSaveOpen(false)}>
          <Alert>{saveError}</Alert>
          <form onSubmit={save}>
            <label className="form-label" htmlFor="st">{t('live.fTitle')}</label>
            <input id="st" className="form-control mb-3" autoFocus value={saveForm.title} onChange={(e) => setSaveForm({ ...saveForm, title: e.target.value })} placeholder={t('live.phTitle')} />
            <label className="form-label" htmlFor="ss">{t('live.fSubject')}</label>
            <input id="ss" className="form-control mb-3" value={saveForm.subject} onChange={(e) => setSaveForm({ ...saveForm, subject: e.target.value })} placeholder={t('live.phSubject')} />
            <ClassPicker id="sc" value={saveForm.course} onChange={(course) => setSaveForm({ ...saveForm, course })} />
            <p className="small text-muted">{t('live.willSave', { n: captions.length })}</p>
            <button className="btn btn-primary" disabled={saving}>{saving ? t('common.saving') : t('live.save')}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
