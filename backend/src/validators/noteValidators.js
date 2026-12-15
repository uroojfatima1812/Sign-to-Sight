import { body, query } from 'express-validator';
import { idParam, listQueryRules } from './common.js';

export const listNotesRules = [...listQueryRules, query('lecture').optional().isMongoId().withMessage('Invalid ID supplied.')];
export const noteIdRules = [idParam()];
export const saveNoteRules = [
  body('lecture').isMongoId().withMessage('Invalid ID supplied.'),
  body('caption').isMongoId().withMessage('Invalid ID supplied.'),
  body('text').optional({ values: 'null' }).isString().withMessage('Note must be text.').bail().trim().isLength({ max: 1000 }).withMessage('Note is too long (max 1000 characters).'),
];
export const updateNoteRules = [
  idParam(),
  body('text').isString().withMessage('Note must be text.').bail().trim().isLength({ max: 1000 }).withMessage('Note is too long (max 1000 characters).'),
];
