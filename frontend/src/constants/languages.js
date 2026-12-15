// Speech-recognition languages (what the teacher speaks)
export const SPEECH_LANGS = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'ur-PK', label: 'Urdu (Pakistan)' },
];
// Translation targets (must match TRANSLATE_LANGS in backend/src/services/translateService.js)
export const TRANSLATE_TO = [
  { code: '', label: 'No translation' },
  { code: 'ur', label: 'Urdu' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ar', label: 'Arabic' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'fr', label: 'French' },
];
