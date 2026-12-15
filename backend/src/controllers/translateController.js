import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { translateText, TRANSLATE_LANGS } from '../services/translateService.js';

export const translate = asyncHandler(async (req, res) => {
  const { text, to = 'ur' } = req.body;
  const fromRaw = String(req.body.from || 'en');
  const from = TRANSLATE_LANGS.includes(fromRaw) ? fromRaw : fromRaw.split('-')[0];
  sendSuccess(res, await translateText({ text, from, to }));
});
