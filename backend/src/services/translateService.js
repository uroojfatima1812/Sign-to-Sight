// External service integration: MyMemory Translation API (free, no key). The browser calls OUR backend,
// which calls MyMemory, so the third-party service is never exposed to clients and can be validated and rate-limited.
import { ApiError } from '../utils/ApiError.js';

export const TRANSLATE_LANGS = ['en', 'ur', 'hi', 'ar', 'pa', 'fr', 'es', 'de', 'zh-CN'];

export async function translateText({ text, from, to }) {
  if (from === to) return { translation: text, provider: 'none' };
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${from}|${to}`)}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const data = await r.json();
    const translation = data?.responseData?.translatedText;
    // MyMemory answers HTTP 200 even when it refuses (quota used up): the "translation" is then a warning message
    const refused = Number(data?.responseStatus) !== 200 || /^MYMEMORY WARNING|INVALID (TARGET|SOURCE) LANGUAGE/i.test(String(translation));
    if (!r.ok || !translation || refused) throw new Error('No translation returned');
    return { translation, provider: 'MyMemory' };
  } catch {
    throw new ApiError(502, 'Translation service is unavailable right now.');
  }
}
