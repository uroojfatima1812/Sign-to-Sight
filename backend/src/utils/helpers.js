import crypto from 'node:crypto';

export const escapeRegex = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const countWords = (text = '') => String(text).split(/\s+/).filter(Boolean).length;
export const containsRegex = (value, max = 100) => {
  const q = typeof value === 'string' ? value.trim().slice(0, max) : '';
  return q ? new RegExp(escapeRegex(q), 'i') : null;
};
// Constant-time comparison (invitation codes)
export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
