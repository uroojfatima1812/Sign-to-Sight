// The sign engine: turns caption text into sign cards.
//  1. Phrases first ("thank you"), then single words.
//  2. Word forms: teaching/teaches/taught-like endings are reduced (teaching -> teach).
//  3. Aliases set by the admin (hi, hey, salam -> hello).
//  4. Unknown words are fingerspelled letter by letter (if the alphabet is uploaded).
//  5. Unknown content words are returned in `missing` so admins can add them.

const STOP = new Set(
  `a an the and or but if of to in on at by for with from as is are was were be been being am it its this that these those
   i you he she we they me my your our their his her them us do does did done have has had will would can could should may might
   shall must so than then there here what which who whom whose when where why how also just very too really about into over under
   up down out off more most some any each every other such own same only not nor yet still even much many few all both either
   neither one two three let lets like get got going gonna will oh um uh ah okay well now`.split(/\s+/)
);

export const tokenize = (text = '') => text.split(/\s+/).filter(Boolean);
export const normalize = (t = '') =>
  t.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

export function buildSignIndex(signs) {
  const words = new Map();
  const letters = new Map();
  // real words first, then aliases (a real word is never overwritten by an alias)
  signs.forEach((s) => {
    if (s.category === 'Alphabet' && s.word.length === 1) letters.set(s.word, s);
    else words.set(s.word.toLowerCase(), s);
  });
  signs.forEach((s) => {
    if (s.category === 'Alphabet') return;
    (s.aliases || []).forEach((a) => !words.has(a.toLowerCase()) && words.set(a.toLowerCase(), s));
  });
  return { words, letters, size: words.size };
}

// Simple English word-form reduction. Order matters: most likely forms first.
function candidates(w) {
  const c = [w];
  if (w.endsWith("'s")) c.push(w.slice(0, -2));
  if (w.endsWith('ies') && w.length > 4) c.push(w.slice(0, -3) + 'y');
  if (w.endsWith('es') && w.length > 3) c.push(w.slice(0, -2));
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) c.push(w.slice(0, -1));
  if (w.endsWith('ing') && w.length > 5) {
    const b = w.slice(0, -3);
    c.push(b, b + 'e');
    if (b[b.length - 1] === b[b.length - 2]) c.push(b.slice(0, -1));
  }
  if (w.endsWith('ied') && w.length > 4) c.push(w.slice(0, -3) + 'y');
  if (w.endsWith('ed') && w.length > 4) {
    const b = w.slice(0, -2);
    c.push(b, b + 'e', w.slice(0, -1));
    if (b[b.length - 1] === b[b.length - 2]) c.push(b.slice(0, -1));
  }
  if (w.endsWith('ly') && w.length > 4) c.push(w.slice(0, -2));
  if (w.endsWith('er') && w.length > 4) c.push(w.slice(0, -2), w.slice(0, -1));
  if (w.endsWith('ers') && w.length > 5) c.push(w.slice(0, -3));
  return c;
}

/**
 * @param tokens  array of raw words (use tokenize())
 * @returns { items: [{kind:'sign'|'spell', word, sign?, letters?, index}], missing: [word] }
 * `index` is the position of the word in `tokens`, used to sync cards with playing video.
 */
export function matchTokens(tokens, dict, { spell = true } = {}) {
  const items = [];
  const missing = [];
  if (!dict || !dict.size) return { items, missing };
  const words = tokens.map(normalize);
  let i = 0;
  while (i < words.length) {
    const w = words[i];
    if (!w) { i++; continue; }

    let hit = null;
    for (let n = Math.min(3, words.length - i); n >= 2 && !hit; n--) {
      const phrase = words.slice(i, i + n).join(' ');
      if (dict.words.has(phrase)) hit = { sign: dict.words.get(phrase), len: n, word: phrase };
    }
    if (!hit) {
      for (const c of candidates(w)) {
        if (dict.words.has(c)) { hit = { sign: dict.words.get(c), len: 1, word: w }; break; }
      }
    }
    if (hit) {
      items.push({ kind: 'sign', word: hit.word, sign: hit.sign, index: i });
      i += hit.len;
      continue;
    }

    if (!STOP.has(w) && /^[a-z][a-z'-]*$/.test(w) && w.length > 1) {
      missing.push(w.replace(/'s$/, ''));
      const letters = [...w.replace(/[^a-z]/g, '')];
      if (spell && letters.length <= 12 && letters.every((ch) => dict.letters.has(ch))) {
        items.push({ kind: 'spell', word: w, letters: letters.map((ch) => dict.letters.get(ch)), index: i });
      }
    }
    i++;
  }
  return { items, missing };
}

export const matchText = (text, dict, opts) => matchTokens(tokenize(text), dict, opts);
