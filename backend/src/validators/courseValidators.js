import { body } from 'express-validator';
import { idParam, listQueryRules } from './common.js';

const name = body('name').isString().withMessage('Please give the class a name.').bail().trim().isLength({ min: 1, max: 80 }).withMessage('Please give the class a name (max 80 characters).');
const subject = body('subject').optional({ values: 'null' }).isString().trim().isLength({ max: 80 }).withMessage('Subject is too long (max 80 characters).');
export const listCoursesRules = [...listQueryRules];
export const courseIdRules = [idParam()];
export const createCourseRules = [name, subject];
export const updateCourseRules = [idParam(), name.optional(), subject];
export const joinCourseRules = [body('code').isString().withMessage('Please enter the class code.').bail().trim().isLength({ min: 4, max: 12 }).withMessage('That does not look like a class code.').matches(/^[A-Za-z0-9]+$/).withMessage('That does not look like a class code.')];
