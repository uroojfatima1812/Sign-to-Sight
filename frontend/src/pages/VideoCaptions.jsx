import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useWhisper, { MODELS } from '../hooks/useWhisper';
import { decodeFile, downsample, rms, isNoise, toSegments, toSrt } from '../utils/audio.js';
import useSignDictionary from '../hooks/useSignDictionary';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { createLecture } from '../services/lectureService.js';
import { errMsg } from '../utils/errors.js';
import { downloadText, safeFileName } from '../utils/download.js';
import { mmss } from '../utils/format.js';
import { ROUTES } from '../constants/routes.js';
import ClassPicker from '../components/ClassPicker';
import { matchTokens, tokenize } from '../utils/signs';
import Alert from '../components/Alert';
import Waveform from '../components/Waveform';
import SignStrip from '../components/SignStrip';
import CaptionFeed from '../components/CaptionFeed';
import Icon from '../components/Icon';

const LIVE_CHUNK_SECONDS = 6;

/* ===================== Recorded video / audio file ===================== */
function RecordedMode({ whisper, dict, report }) {
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState('');
  const [modelKey, setModelKey] = useState('en');
  const [language, setLanguage] = useState('urdu');
  const [segments, setSegments] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(0);
  const [over, setOver] = useState(false);
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [saving, setSaving] = useState(false);
  const videoRef = useRef(null);
  const activeRef = useRef(null);

  const pick = (f) => {
    if (!f) return;
    if (!/^(video|audio)\//.test(f.type)) return setError(t('video.errType'));
    if (f.size > 250 * 1024 * 1024) return setError(t('video.errSize'));
    setError('');
    setFile(f);
    setSegments([]);
    setTitle(f.name.replace(/\.[^.]+$/, ''));
    if (url) URL.revokeObjectURL(url);
    setUrl(URL.createObjectURL(f));
  };

  const run = async () => {
    setBusy(true);
    setError('');
    setSegments([]);
    try {
      const { data, duration: d } = await decodeFile(file);
      const out = await whisper.transcribe(data, { model: MODELS[modelKey].id, language });
      const segs = toSegments(out, d);
      if (!segs.length) throw new Error(t('video.errNoSpeech'));
      setSegments(segs);
    } catch (e) {
      setError(/decode/i.test(e.message) ? t('video.errDecode') : t('video.errCaption', { msg: e.message }));
    } finally {
      setBusy(false);
    }
  };

  // Match every segment once; report words with no sign
  const matches = useMemo(() => segments.map((s) => matchTokens(tokenize(s.text), dict, { spell: true })), [segments, dict]);
  useEffect(() => {
    if (matches.length) report([...new Set(matches.flatMap((m) => m.missing))]);
  }, [matches, report]);

  const active = segments.findIndex((s) => now >= s.start && now < s.end);
  const seg = segments[active];
  const tokens = seg ? tokenize(seg.text) : [];
  const wordNow = seg ? Math.min(tokens.length - 1, Math.floor(((now - seg.start) / Math.max(0.1, seg.end - seg.start)) * tokens.length)) : -1;
  const cards = seg ? matches[active].items.filter((it) => it.index <= wordNow).slice(-6) : [];

  useEffect(() => { activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [active]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const downloadSrt = () => downloadText(toSrt(segments), `${safeFileName(title, 'captions')}.srt`);

  const save = async () => {
    setSaving(true);
    try {
      const base = Date.now();
      const lecture = await createLecture({
        title: title || t('video.defaultTitle'),
        subject: t('video.subjectVideo'),
        course: courseId || null,
        captions: segments.map((s) => ({ text: s.text, time: new Date(base + s.start * 1000).toISOString() })),
      });
      navigate(ROUTES.lecture(lecture._id));
    } catch (e) { setError(errMsg(e)); setSaving(false); }
  };

  return (
    <>
      <Alert onClose={() => setError('')}>{error}</Alert>

      {!file && (
        <label className={`drop ${over ? 'over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}>
          <input type="file" accept="video/*,audio/*" hidden onChange={(e) => pick(e.target.files[0])} />
          <div className="feature-icon amber mx-auto"><Icon name="video" size={24} /></div>
          <div className="h5 mb-1">{t('video.dropTitle')}</div>
          <div className="text-muted small">{t('video.dropHint')}</div>
        </label>
      )}

      {file && (
        <div className="row g-3">
          <div className="col-lg-8">
            <div className="video-wrap">
              <video ref={videoRef} src={url} controls onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} onSeeked={(e) => setNow(e.currentTarget.currentTime)} />
              {seg && <div className="video-sub" aria-live="polite"><span>{seg.text}</span></div>}
            </div>
            {segments.length > 0 && <SignStrip items={cards} hint={t('video.playHint')} />}
          </div>

          <div className="col-lg-4">
            {segments.length === 0 ? (
              <div className="panel">
                <h2 className="h6 mb-3">{file.name}</h2>
                <label className="form-label small" htmlFor="md">{t('video.speechModel')}</label>
                <select id="md" className="form-select form-select-sm mb-3" value={modelKey} onChange={(e) => setModelKey(e.target.value)} disabled={busy}>
                  {Object.entries(MODELS).map(([k, m]) => <option key={k} value={k}>{t(m.labelKey)}</option>)}
                </select>
                {modelKey === 'multi' && (
                  <>
                    <label className="form-label small" htmlFor="ml">{t('video.spokenLang')}</label>
                    <select id="ml" className="form-select form-select-sm mb-3" value={language} onChange={(e) => setLanguage(e.target.value)} disabled={busy}>
                      {['urdu', 'english', 'hindi', 'arabic', 'punjabi'].map((k) => <option key={k} value={k}>{t(`video.lang.${k}`)}</option>)}
                    </select>
                  </>
                )}
                {busy ? (
                  <>
                    <div className="small mb-2">{whisper.progress.message || t('video.reading')}</div>
                    <div className="progress mb-2"><div className="progress-bar" style={{ width: `${whisper.progress.percent || 8}%` }} /></div>
                    <Waveform active bars={30} height={36} />
                  </>
                ) : (
                  <>
                    <button className="btn btn-primary w-100 mb-2" onClick={run}>{t('video.generate')}</button>
                    <button className="btn btn-outline-secondary w-100" onClick={() => { setFile(null); setUrl(''); }}>{t('video.another')}</button>
                  </>
                )}
              </div>
            ) : (
              <div className="panel p-2">
                <div className="d-flex flex-wrap gap-2 p-2">
                  <button className="btn btn-sm btn-outline-secondary" onClick={downloadSrt}>{t('video.srt')}</button>
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => { setSegments([]); }}>{t('video.redo')}</button>
                  {user && <span className="ms-auto"><ClassPicker id="vc" compact value={courseId} onChange={setCourseId} /></span>}
                  {user ? <button className="btn btn-sm btn-primary" onClick={save} disabled={saving}>{saving ? t('common.saving') : t('video.saveAs')}</button>
                    : <Link to={ROUTES.login} className="btn btn-sm btn-outline-primary ms-auto">{t('video.loginToSave')}</Link>}
                </div>
                <div className="transcript" role="list">
                  {segments.map((s, i) => (
                    <button key={i} ref={i === active ? activeRef : null} role="listitem" className={`t-item ${i === active ? 'on' : ''}`} onClick={() => { videoRef.current.currentTime = s.start + 0.01; videoRef.current.play(); }}>
                      <small>{mmss(s.start)}</small>
                      {i === active
                        ? tokens.map((w, k) => <span key={k} className={`w ${k < wordNow ? 'past' : k === wordNow ? 'now' : ''}`}>{w} </span>)
                        : s.text}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ===================== Live tab / online class ===================== */
function LiveTabMode({ whisper, dict, report }) {
  const { t } = useLang();
  const [running, setRunning] = useState(false);
  const [captions, setCaptions] = useState([]);
  const [error, setError] = useState('');
  const [lag, setLag] = useState(false);
  const [fontSize, setFontSize] = useState(28);
  const boxRef = useRef(null);
  const stopRef = useRef(null);
  const idRef = useRef(0);
  const inflight = useRef(0);

  useEffect(() => { if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight; }, [captions]);
  useEffect(() => () => stopRef.current?.(), []);

  const items = useMemo(
    () => matchTokens(tokenize(captions.slice(-2).map((c) => c.text).join(' ')), dict, { spell: true }).items.slice(-7),
    [captions, dict]
  );

  const start = async () => {
    setError('');
    if (!navigator.mediaDevices?.getDisplayMedia) return setError(t('video.live.noCapture'));
    let stream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    } catch {
      return setError(t('video.live.cancelled'));
    }
    if (!stream.getAudioTracks().length) {
      stream.getTracks().forEach((tr) => tr.stop());
      return setError(t('video.live.noAudio'));
    }

    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    let buf = [];
    let len = 0;
    proc.onaudioprocess = (e) => {
      const d = new Float32Array(e.inputBuffer.getChannelData(0));
      buf.push(d);
      len += d.length;
      if (len >= ctx.sampleRate * LIVE_CHUNK_SECONDS) {
        const all = new Float32Array(len);
        let o = 0;
        buf.forEach((b) => { all.set(b, o); o += b.length; });
        buf = []; len = 0;
        if (rms(all) < 0.004) return; // silence
        if (inflight.current >= 3) { setLag(true); return; }
        setLag(false);
        inflight.current++;
        whisper.transcribe(downsample(all, ctx.sampleRate), { model: MODELS.en.id })
          .then((out) => {
            const text = (out.text || '').trim();
            if (isNoise(text)) return;
            const id = ++idRef.current;
            setCaptions((c) => [...c, { id, text, time: new Date().toISOString() }]);
            report(matchTokens(tokenize(text), dict, { spell: false }).missing);
          })
          .catch((e) => setError(t('video.live.problem', { msg: e.message })))
          .finally(() => { inflight.current--; });
      }
    };
    src.connect(proc);
    proc.connect(ctx.destination);

    const stop = () => {
      proc.disconnect(); src.disconnect(); ctx.close();
      stream.getTracks().forEach((tr) => tr.stop());
      stopRef.current = null;
      setRunning(false);
    };
    stopRef.current = stop;
    stream.getAudioTracks()[0].addEventListener('ended', stop);
    setRunning(true);
  };

  return (
    <>
      <Alert onClose={() => setError('')}>{error}</Alert>
      <Alert type="warning">{t('video.live.experimental')}</Alert>
      {lag && <Alert type="info">{t('video.live.lag')}</Alert>}
      <div className="row g-3">
        <div className="col-lg-9">
          <div className={`stage ${running ? 'live' : ''}`}>
            <div className="panel py-2 mb-2"><Waveform active={running} bars={48} height={44} /></div>
            <CaptionFeed captions={captions} interim="" listening={running} fontSize={fontSize} contrast boxRef={boxRef}
              emptyIdle={t('video.live.emptyIdle')} emptyLive={t('video.live.emptyLive')} />
            <SignStrip items={items} />
          </div>
          <div className="d-flex flex-wrap gap-2 mt-3">
            {!running ? <button className="btn btn-success btn-lg" onClick={start}><Icon name="monitor" size={18} /> {t('video.live.share')}</button>
              : <button className="btn btn-danger btn-lg" onClick={() => stopRef.current?.()}>{t('video.live.stop')}</button>}
            <button className="btn btn-outline-secondary btn-lg" onClick={() => setCaptions([])} disabled={!captions.length}>{t('live.clear')}</button>
          </div>
        </div>
        <div className="col-lg-3">
          <div className="panel">
            <label className="form-label small" htmlFor="lf">{t('live.textSize', { n: fontSize })}</label>
            <input id="lf" type="range" min="16" max="64" className="form-range" value={fontSize} onChange={(e) => setFontSize(+e.target.value)} />
          </div>
        </div>
      </div>
    </>
  );
}

export default function VideoCaptions() {
  const { t } = useLang(); // this page is only reachable by teachers and admins (see App.jsx)
  const [mode, setMode] = useState('file');
  const whisper = useWhisper();
  const { dict, report } = useSignDictionary();

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
        <div>
          <h1 className="h2 mb-1">{t('nav.video')}</h1>
          <p className="text-muted mb-0">{t('video.subTeacher')}</p>
        </div>
        <div className="mode-tabs" role="tablist">
            <button role="tab" aria-selected={mode === 'file'} className={mode === 'file' ? 'on' : ''} onClick={() => setMode('file')}>{t('video.tabFile')}</button>
            <button role="tab" aria-selected={mode === 'live'} className={mode === 'live' ? 'on' : ''} onClick={() => setMode('live')}>{t('video.tabLive')}</button>
        </div>
      </div>
      {mode === 'file' ? <RecordedMode whisper={whisper} dict={dict} report={report} /> : <LiveTabMode whisper={whisper} dict={dict} report={report} />}
    </div>
  );
}
