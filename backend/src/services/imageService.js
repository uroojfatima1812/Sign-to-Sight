// Safe handling of uploaded sign images (manual section 4.1: "avoid untrusted SVG without sanitization").
// Checks: allowed declared type; real bytes match the type (magic numbers); SVG has no scripts/handlers/external refs; size limit.
export const MAX_DATA_URL_LENGTH = 900000; // ~650 KB image
export const IMAGE_MESSAGE = 'Please upload a PNG, JPG, GIF, WEBP or SVG image under 650 KB.';
const HEADER = /^data:(image\/(?:png|jpe?g|gif|webp|svg\+xml));base64,$/i;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const startsWith = (buf, bytes) => bytes.every((b, i) => buf[i] === b);

function detectRaster(buf) {
  if (buf.length < 12) return null;
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  const h6 = buf.subarray(0, 6).toString('latin1');
  if (h6 === 'GIF87a' || h6 === 'GIF89a') return 'image/gif';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}
const UNSAFE_SVG = [
  /<\s*script/i, /<\s*foreignObject/i, /<\s*(iframe|embed|object|audio|video|link|meta)\b/i, /<!ENTITY/i,
  /\son[a-z]+\s*=/i, /javascript\s*:/i, /data\s*:\s*text\/html/i,
  /(?:xlink:)?href\s*=\s*["']?\s*(?:https?:)?\/\//i, /@import/i, /url\(\s*["']?\s*(?:https?:)?\/\//i,
];
const isSafeSvg = (buf) => { const t = buf.toString('utf8'); return /<svg[\s>]/i.test(t) && !UNSAFE_SVG.some((rx) => rx.test(t)); };

export function inspectDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || dataUrl.length > MAX_DATA_URL_LENGTH) return { ok: false };
  const comma = dataUrl.indexOf(',');
  if (comma < 0 || comma > 40) return { ok: false };
  const head = HEADER.exec(dataUrl.slice(0, comma + 1));
  const body = dataUrl.slice(comma + 1);
  if (!head || !body || !BASE64.test(body)) return { ok: false };
  const declared = head[1].toLowerCase().replace('image/jpg', 'image/jpeg');
  const buffer = Buffer.from(body, 'base64');
  if (declared === 'image/svg+xml') return isSafeSvg(buffer) ? { ok: true, mime: declared, buffer } : { ok: false };
  return detectRaster(buffer) === declared ? { ok: true, mime: declared, buffer } : { ok: false };
}
export const isValidImage = (dataUrl) => inspectDataUrl(dataUrl).ok;
export function decodeStoredImage(dataUrl) {
  const comma = String(dataUrl).indexOf(',');
  return { mime: /^data:([^;,]+)/.exec(dataUrl)?.[1] || 'application/octet-stream', buffer: Buffer.from(dataUrl.slice(comma + 1), 'base64') };
}
