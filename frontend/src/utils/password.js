// Client-side mirror of backend/src/utils/password.js (the server is still the final judge).
const COMMON = new Set([
  'password', 'password1', 'password123', 'passw0rd', '12345678', '123456789', '1234567890',
  'qwerty123', 'qwertyuiop', 'iloveyou', 'admin123', 'welcome1', 'letmein123', 'abc12345',
  'pakistan123', 'student123', 'teacher123', '11111111', '00000000',
]);

// Each rule: key (used for i18n 'pw.rule.<key>'), test function
export const RULES = [
  { key: 'len', test: (p) => p.length >= 8 && new TextEncoder().encode(p).length <= 72 },
  { key: 'upper', test: (p) => /[A-Z]/.test(p) },
  { key: 'lower', test: (p) => /[a-z]/.test(p) },
  { key: 'digit', test: (p) => /\d/.test(p) },
  { key: 'symbol', test: (p) => /[^A-Za-z0-9\s]/.test(p) },
];

const hasSpace = (p) => /\s/.test(p);
const isPersonal = (p, { name = '', email = '' } = {}) => {
  const lower = p.toLowerCase();
  const local = String(email).split('@')[0].toLowerCase();
  const parts = String(name).toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
  return (local.length >= 4 && lower.includes(local)) || parts.some((w) => lower.includes(w));
};

// Returns { rules: [{key, ok}], extra: ['space'|'personal'|'common'], valid, score (0-4) }
export function checkPassword(password = '', who = {}) {
  const rules = RULES.map((r) => ({ key: r.key, ok: r.test(password) }));
  const extra = [];
  if (password && hasSpace(password)) extra.push('space');
  if (password && isPersonal(password, who)) extra.push('personal');
  if (password && (COMMON.has(password.toLowerCase()) || /password|qwerty|12345/i.test(password))) extra.push('common');
  const passed = rules.filter((r) => r.ok).length;
  const valid = passed === rules.length && extra.length === 0;
  // Strength meter: 0 empty/very weak ... 4 strong
  let score = 0;
  if (password) {
    score = Math.min(passed, 4);
    if (valid && password.length >= 12) score = 4;
    else if (valid) score = 3;
    if (extra.length) score = Math.min(score, 1);
  }
  return { rules, extra, valid, score };
}

// First problem as an i18n key suffix (for a single error message), or null when valid
export function firstProblem(password, who) {
  const { rules, extra } = checkPassword(password, who);
  const bad = rules.find((r) => !r.ok);
  return bad ? bad.key : extra[0] || null;
}
