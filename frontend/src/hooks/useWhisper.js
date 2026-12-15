import { useCallback, useEffect, useRef, useState } from 'react';
import { tr } from '../utils/i18n.js';

// labelKey is translated in the page: t(MODELS.en.labelKey)
export const MODELS = {
  en: { id: 'Xenova/whisper-tiny.en', labelKey: 'video.model.en' },
  multi: { id: 'Xenova/whisper-base', labelKey: 'video.model.multi' },
};

// Wraps the Whisper web worker: returns transcribe(audio, opts) and progress info.
export default function useWhisper() {
  const workerRef = useRef(null);
  const pending = useRef(new Map());
  const idRef = useRef(0);
  const files = useRef({});
  const [progress, setProgress] = useState({ message: '', percent: 0 });

  const getWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    const w = new Worker(new URL('../workers/whisper.worker.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') {
        const p = m.p;
        if (p.status === 'progress' && p.file) {
          files.current[p.file] = { loaded: p.loaded, total: p.total };
          const all = Object.values(files.current);
          const total = all.reduce((n, f) => n + (f.total || 0), 0);
          const loaded = all.reduce((n, f) => n + (f.loaded || 0), 0);
          setProgress({ message: tr('whisper.downloading'), percent: total ? Math.round((loaded / total) * 100) : 0 });
        }
      } else if (m.type === 'status') {
        setProgress({ message: m.text, percent: 100 });
      } else if (m.type === 'done' || m.type === 'error') {
        const p = pending.current.get(m.id);
        pending.current.delete(m.id);
        if (p) (m.type === 'done' ? p.resolve(m.out) : p.reject(new Error(m.message)));
      }
    };
    w.onerror = (e) => {
      pending.current.forEach((p) => p.reject(new Error(e.message || tr('whisper.crashed'))));
      pending.current.clear();
    };
    workerRef.current = w;
    return w;
  }, []);

  const transcribe = useCallback(
    (audio, { model, language } = {}) =>
      new Promise((resolve, reject) => {
        const id = ++idRef.current;
        pending.current.set(id, { resolve, reject });
        getWorker().postMessage({ type: 'transcribe', id, audio, model, language }, [audio.buffer]);
      }),
    [getWorker]
  );

  useEffect(() => () => workerRef.current?.terminate(), []);
  return { transcribe, progress, busyCount: () => pending.current.size };
}
