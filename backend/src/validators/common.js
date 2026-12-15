import { param, query } from 'express-validator';

export const idParam = (name = 'id') => param(name).isMongoId().withMessage('Invalid ID supplied.');
// Out-of-range page/limit/sort values are not errors: utils/pagination.js falls back to safe defaults.
export const listQueryRules = [
  query('q').optional().isString().withMessage('Search text must be text.').isLength({ max: 100 }).withMessage('Search text is too long (max 100 characters).'),
];
