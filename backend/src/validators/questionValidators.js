import { body, query } from 'express-validator';
import { idParam, listQueryRules } from './common.js';

const status = query('status').optional().isIn(['open', 'answered']).withMessage('Invalid status.');
export const listQuestionsRules = [...listQueryRules, status, query('lecture').optional().isMongoId().withMessage('Invalid ID supplied.')];
export const askRules = [
  body('lecture').isMongoId().withMessage('Invalid ID supplied.'),
  body('caption').optional({ values: 'null' }).isMongoId().withMessage('Invalid ID supplied.'),
  body('text').isString().withMessage('Please type your question.').bail().trim().isLength({ min: 3, max: 500 }).withMessage('Your question must be 3 to 500 characters.'),
];
export const answerRules = [idParam(), body('answer').isString().withMessage('Please type an answer.').bail().trim().isLength({ min: 1, max: 1000 }).withMessage('Your answer must be 1 to 1000 characters.')];
export const questionIdRules = [idParam()];
