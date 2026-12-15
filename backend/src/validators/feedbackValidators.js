import { body } from 'express-validator';
import { idParam, listQueryRules } from './common.js';

export const listFeedbackRules = [...listQueryRules];
export const feedbackIdRules = [idParam()];
export const createFeedbackRules = [
  body('subject').isString().withMessage('Subject and message are required.').bail().trim().isLength({ min: 1, max: 100 }).withMessage('Subject and message are required (subject max 100 characters).'),
  body('message').isString().withMessage('Subject and message are required.').bail().trim().isLength({ min: 1, max: 1500 }).withMessage('Subject and message are required (message max 1500 characters).'),
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.').toInt(),
];
export const updateFeedbackRules = [
  idParam(),
  body('status').optional().isIn(['open', 'reviewed', 'resolved']).withMessage('Invalid status.'),
  body('adminReply').optional().isString().isLength({ max: 1500 }).withMessage('Reply is too long (max 1500 characters).'),
];
