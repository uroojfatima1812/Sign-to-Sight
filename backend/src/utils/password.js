// Shared password policy (register, change password, admin user routes). Mirrored in frontend/src/utils/password.js.
const COMMON = new Set(['password', 'password1', 'password123', 'passw0rd', '12345678', '123456789', '1234567890', 'qwerty123', 'qwertyuiop', 'iloveyou', 'admin123', 'welcome1', 'letmein123', 'abc12345', 'pakistan123', 'student123', 'teacher123', '11111111', '00000000']);
const MSG = {
  len: { en: 'Password must be 8 to 72 characters long.', ur: 'پاس ورڈ 8 سے 72 حروف کا ہونا چاہیے۔' },
  upper: { en: 'Password must include an uppercase letter (A-Z).', ur: 'پاس ورڈ میں ایک بڑا انگریزی حرف (A-Z) ہونا چاہیے۔' },
  lower: { en: 'Password must include a lowercase letter (a-z).', ur: 'پاس ورڈ میں ایک چھوٹا انگریزی حرف (a-z) ہونا چاہیے۔' },
  digit: { en: 'Password must include a number (0-9).', ur: 'پاس ورڈ میں ایک عدد (0-9) ہونا چاہیے۔' },
  symbol: { en: 'Password must include a symbol such as ! @ # $ %.', ur: 'پاس ورڈ میں ایک علامت جیسے ! @ # $ % ہونی چاہیے۔' },
  space: { en: 'Password cannot contain spaces.', ur: 'پاس ورڈ میں خالی جگہ نہیں ہو سکتی۔' },
  personal: { en: 'Password cannot contain your name or email.', ur: 'پاس ورڈ میں آپ کا نام یا ای میل شامل نہیں ہونا چاہیے۔' },
  common: { en: 'That password is too common. Choose something harder to guess.', ur: 'یہ پاس ورڈ بہت عام ہے۔ کوئی مشکل پاس ورڈ چنیں۔' },
};
export const failedRules = (password, { name = '', email = '' } = {}) => {
  const p = typeof password === 'string' ? password : '';
  const failed = [];
  if (p.length < 8 || Buffer.byteLength(p) > 72) failed.push('len'); // bcrypt ignores bytes after 72
  if (!/[A-Z]/.test(p)) failed.push('upper');
  if (!/[a-z]/.test(p)) failed.push('lower');
  if (!/\d/.test(p)) failed.push('digit');
  if (!/[^A-Za-z0-9\s]/.test(p)) failed.push('symbol');
  if (/\s/.test(p)) failed.push('space');
  const lower = p.toLowerCase();
  const local = String(email).split('@')[0].toLowerCase();
  const nameParts = String(name).toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
  if ((local.length >= 4 && lower.includes(local)) || nameParts.some((w) => lower.includes(w))) failed.push('personal');
  if (COMMON.has(lower) || /password|qwerty|12345/.test(lower)) failed.push('common');
  return failed;
};
export const passwordError = (password, user, lang = 'en') => {
  const failed = failedRules(password, user);
  return failed.length ? { code: 'WEAK_PASSWORD', failed, message: MSG[failed[0]][lang === 'ur' ? 'ur' : 'en'] } : null;
};
