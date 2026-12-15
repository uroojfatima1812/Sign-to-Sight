// Small server-side translation helper. The client sends "X-Lang: ur" or "en" with every request.
const M = {
  LOGIN_REQUIRED: { en: 'Please log in to continue.', ur: 'جاری رکھنے کے لیے لاگ اِن کریں۔' },
  SESSION_EXPIRED: { en: 'Your session has expired. Please log in again.', ur: 'آپ کا سیشن ختم ہو گیا ہے۔ براہِ کرم دوبارہ لاگ اِن کریں۔' },
  NO_PERMISSION: { en: 'You do not have permission to do this.', ur: 'آپ کو یہ کام کرنے کی اجازت نہیں ہے۔' },
  LIVE_TEACHERS_ONLY: { en: 'Live captioning is available to teachers and administrators only.', ur: 'لائیو کیپشن صرف اساتذہ اور ایڈمنسٹریٹرز کے لیے ہے۔' },
  RECORD_TEACHERS_ONLY: { en: 'Recording and saving lectures is for teachers and administrators. Students can read shared lectures.', ur: 'لیکچر ریکارڈ اور محفوظ کرنا صرف اساتذہ اور ایڈمنسٹریٹرز کے لیے ہے۔ طلبہ شیئر شدہ لیکچرز پڑھ سکتے ہیں۔' },
  SHARE_TEACHERS_ADMIN_ONLY: { en: 'Only administrators can share a lecture with teachers.', ur: 'لیکچر اساتذہ سے شیئر کرنا صرف ایڈمنسٹریٹرز کر سکتے ہیں۔' },
  TEACHER_CODE_REQUIRED: { en: 'A valid teacher invitation code is required to register as a teacher.', ur: 'استاد کے طور پر رجسٹر ہونے کے لیے درست دعوتی کوڈ درکار ہے۔' },
  GOOGLE_NOT_CONFIGURED: { en: 'Google sign-in is not set up on this server yet.', ur: 'اس سرور پر گوگل سائن اِن ابھی سیٹ اپ نہیں ہے۔' },
  GOOGLE_INVALID: { en: 'Google sign-in failed. Please try again.', ur: 'گوگل سائن اِن ناکام ہو گیا۔ براہِ کرم دوبارہ کوشش کریں۔' },
  GOOGLE_UNVERIFIED: { en: 'Your Google email address is not verified.', ur: 'آپ کا گوگل ای میل پتہ تصدیق شدہ نہیں ہے۔' },
  PASSWORD_SAME: { en: 'Your new password must be different from the current one.', ur: 'نیا پاس ورڈ موجودہ پاس ورڈ سے مختلف ہونا چاہیے۔' },
};
export const langMiddleware = (req, _res, next) => {
  req.lang = String(req.headers['x-lang'] || '').toLowerCase().startsWith('ur') ? 'ur' : 'en';
  next();
};
export const tr = (req, key) => (M[key] || {})[req.lang || 'en'] || key;
