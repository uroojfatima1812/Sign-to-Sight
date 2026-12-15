// Removes keys that enable NoSQL operator injection ("$gt", "a.b") and prototype pollution.
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const clean = (obj, depth = 0) => {
  if (!obj || typeof obj !== 'object' || depth > 12) return obj;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.') || BAD_KEYS.has(key)) delete obj[key];
    else clean(obj[key], depth + 1);
  }
  return obj;
};
export default function sanitize(req, _res, next) {
  clean(req.body);
  clean(req.params);
  clean(req.query);
  next();
}
