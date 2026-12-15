import { body } from 'express-validator';
import { idParam, listQueryRules } from './common.js';
import { emailRule, nameRule, roleRule, strongPassword } from './authValidators.js';

const ROLES = ['student', 'teacher', 'admin'];
export const listUsersRules = [...listQueryRules];
export const createUserRules = [
  nameRule(), emailRule(),
  strongPassword('password', (req) => ({ name: req.body.name, email: req.body.email })),
  body('role').isIn(ROLES).withMessage('Invalid role.'),
];
export const updateUserRules = [
  idParam(),
  body('name').optional().isString().bail().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2 to 60 characters.'),
  roleRule('role', ROLES),
  body('status').optional().isIn(['active', 'blocked']).withMessage('Invalid status.'),
  // Strength of a changed password is checked in userService (needs the stored name and email)
  body('password').optional({ values: 'falsy' }).isString().isLength({ max: 200 }),
];
export const userIdRules = [idParam()];
