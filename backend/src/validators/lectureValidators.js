import { body, query } from 'express-validator';
import { idParam, listQueryRules } from './common.js';

export const listLecturesRules = [...listQueryRules, query('course').optional().isMongoId().withMessage('Invalid ID supplied.')];
export const lectureIdRules = [idParam()];
export const createLectureRules = [
  body('title').isString().withMessage('Please give the lecture a title.').bail().trim().isLength({ min: 1, max: 120 }).withMessage('Please give the lecture a title (max 120 characters).'),
  body('subject').optional({ values: 'null' }).isString().trim().isLength({ max: 80 }).withMessage('Subject is too long (max 80 characters).'),
  body('language').optional({ values: 'null' }).isString().isLength({ max: 10 }).withMessage('Invalid language.'),
  body('course').optional({ values: 'null' }).isMongoId().withMessage('Invalid ID supplied.'),
  body('captions').isArray({ min: 1, max: 5000 }).withMessage('There are no captions to save yet.'),
  body('captions.*.text').isString().withMessage('Every caption needs text.'),
  body('captions.*.translation').optional({ values: 'null' }).isString().withMessage('Invalid translation text.'),
];
export const renameLectureRules = [
  idParam(),
  body('course').optional({ values: 'null' }).isMongoId().withMessage('Invalid ID supplied.'),
  body('title').optional().isString().bail().trim().isLength({ min: 1, max: 120 }).withMessage('Title cannot be empty (max 120 characters).'),
  body('subject').optional().isString().trim().isLength({ max: 80 }).withMessage('Subject is too long (max 80 characters).'),
];
export const shareLectureRules = [idParam(), body('audience').optional().isIn(['students', 'teachers']).withMessage('Invalid audience.')];
export const captionsRules = [idParam(), ...listQueryRules];
