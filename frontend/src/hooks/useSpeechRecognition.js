import { useState, useRef, useCallback, useEffect } from 'react';
import { tr } from '../utils/i18n.js';

const ERROR_KEYS = {
  'not-allowed': 'speech.err.notAllowed',
  'service-not-allowed': 'speech.err.serviceNotAllowed',
  'audio-capture': 'speech.err.audioCapture',
  network: 'speech.err.network',
  'language-not-supported': 'speech.err.language',
};

/**
 * Wraps the browser Web Speech API.
 * - Keeps listening (auto-restarts) until the user presses Stop.
 * - Calls onFinal(text) for each finished sentence; exposes the in-progress text as `interim`.
 */
export default function useSpeechRecognition({ lang = 'en-US', onFinal }) {
  const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const supported = !!SR;
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const recRef = useRef(null);
  const wantRef = useRef(false);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  });

  const build = useCallback(() => {
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let live = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0].transcript.trim();
        if (res.isFinal) {
          if (text) onFinalRef.current?.(text);
        } else {
          live += res[0].transcript;
        }
      }
      setInterim(live);
    };

    rec.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return; // harmless
      setError(ERROR_KEYS[e.error] ? tr(ERROR_KEYS[e.error]) : tr('speech.err.other', { code: e.error }));
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) {
        wantRef.current = false;
      }
    };

    rec.onend = () => {
      setInterim('');
      if (wantRef.current) {
        // Browsers end sessions after silence; restart so captions continue
        setTimeout(() => {
          if (wantRef.current) {
            try {
              rec.start();
            } catch {
              /* already started */
            }
          }
        }, 250);
      } else {
        setListening(false);
      }
    };
    return rec;
  }, [SR, lang]);

  const start = useCallback(() => {
    if (!supported) {
      setError(tr('speech.err.unsupported'));
      return;
    }
    setError('');
    wantRef.current = true;
    recRef.current = build();
    try {
      recRef.current.start();
      setListening(true);
    } catch (e) {
      setError(tr('speech.err.start'));
      wantRef.current = false;
    }
  }, [build, supported]);

  const stop = useCallback(() => {
    wantRef.current = false;
    recRef.current?.stop(); // releases the microphone
    setListening(false);
    setInterim('');
  }, []);

  useEffect(
    () => () => {
      wantRef.current = false;
      recRef.current?.abort();
    },
    []
  );

  return { supported, listening, interim, error, setError, start, stop };
}
