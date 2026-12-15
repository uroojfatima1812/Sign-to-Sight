import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchSignDictionary, reportMissingWords } from '../services/signService.js';
import { apiAssetUrl } from '../services/api.js';
import { buildSignIndex } from '../utils/signs.js';

// The dictionary is shared by every page and fetched once per visit (the server also lets the browser cache it).
// Entries carry only imagePath: each picture is a separate, long-cached file loaded lazily when the card shows.
let cache = null;
let pending = null;
const loadDictionary = () => {
  if (cache) return Promise.resolve(cache);
  pending ||= fetchSignDictionary().then((list) => (cache = list.map((s) => ({ ...s, image: apiAssetUrl(s.imagePath) })))).finally(() => (pending = null));
  return pending;
};

// Loads the dictionary once and batches "missing word" reports to the backend.
export default function useSignDictionary() {
  const [signs, setSigns] = useState(cache || []);
  const [loaded, setLoaded] = useState(!!cache);
  useEffect(() => {
    let active = true;
    loadDictionary().then((list) => active && setSigns(list)).catch(() => {}).finally(() => active && setLoaded(true));
    return () => { active = false; };
  }, []);

  const dict = useMemo(() => buildSignIndex(signs), [signs]);
  const dictRef = useRef(dict);
  dictRef.current = dict;
  const seen = useRef(new Set());
  const queue = useRef([]);
  const timer = useRef(null);

  const flush = useCallback(() => {
    timer.current = null;
    const batch = queue.current.splice(0, 25);
    if (batch.length) reportMissingWords(batch).catch(() => {});
    if (queue.current.length) timer.current = setTimeout(flush, 3000);
  }, []);
  const report = useCallback((words) => {
    if (!dictRef.current.size) return; // never report if the dictionary failed to load
    words.forEach((w) => { if (!seen.current.has(w)) { seen.current.add(w); queue.current.push(w); } });
    if (queue.current.length && !timer.current) timer.current = setTimeout(flush, 3000);
  }, [flush]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return { dict, dictRef, loaded, report };
}
