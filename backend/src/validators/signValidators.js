import { body } from 'express-validator';
import { idParam, listQueryRules } from './common.js';
import { IMAGE_MESSAGE, isValidImage } from '../services/imageService.js';

const wordOk = (w) => typeof w === 'string' && w.trim() && w.trim().split(/\s+/).length <= 3 && w.trim().length <= 40;
const wordRule = (optional = false) => {
  const chain = body('word');
  return (optional ? chain.optional() : chain).custom((w) => { if (!wordOk(w)) throw new Error('Enter the word or phrase (max 3 words).'); return true; });
};
const imageRule = (optional = false) => {
  const chain = body('image');
  return (optional ? chain.optional({ values: 'falsy' }) : chain).custom((img) => { if (!isValidImage(img)) throw new Error(IMAGE_MESSAGE); return true; });
};
const categoryRule = body('category').optional({ values: 'null' }).isString().trim().isLength({ max: 40 }).withMessage('Category is too long (max 40 characters).');

export const listSignsRules = [...listQueryRules];
export const signIdRules = [idParam()];
export const createSignRules = [wordRule(), categoryRule, imageRule(), body('aliases').optional()];
export const upsertSignRules = [wordRule(), categoryRule, imageRule()];
export const updateSignRules = [idParam(), wordRule(true), categoryRule, imageRule(true), body('aliases').optional()];
export const reportMissingRules = [body('words').optional().isArray({ max: 100 }).withMessage('words must be a list.')];
