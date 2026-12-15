import { body } from 'express-validator';
import { TRANSLATE_LANGS } from '../services/translateService.js';

export const translateRules = [
  body('text').isString().withMessage('Text is required (max 500 characters).').bail().isLength({ min: 1, max: 500 }).withMessage('Text is required (max 500 characters).'),
  body('to').optional().isIn(TRANSLATE_LANGS).withMessage('Unsupported language.'),
  body('from').optional().isString().custom((v) => { if (!TRANSLATE_LANGS.includes(v) && !TRANSLATE_LANGS.includes(String(v).split('-')[0])) throw new Error('Unsupported language.'); return true; }),
];
