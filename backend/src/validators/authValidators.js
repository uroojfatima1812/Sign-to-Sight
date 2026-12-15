import { body } from 'express-validator';
import { passwordError } from '../utils/password.js';

export const nameRule = (field = 'name') => body(field).isString().withMessage('Name must be at least 2 characters.').bail().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2 to 60 characters.');
export const emailRule = (field = 'email') => body(field).isString().withMessage('Please enter a valid email address.').bail().trim().toLowerCase().isEmail().withMessage('Please enter a valid email address.').isLength({ max: 254 });
export const roleRule = (field = 'role', allowed = ['student', 'teacher']) => body(field).optional().isIn(allowed).withMessage('Invalid role.');
// who(req) returns { name, email } so the password cannot contain personal details
export const strongPassword = (field, who) =>
  body(field).custom((value, { req }) => {
    const weak = passwordError(value, who(req), req.lang);
    if (weak) throw new Error(weak.message);
    return true;
  });

export const registerRules = [
  nameRule(), emailRule(),
  strongPassword('password', (req) => ({ name: req.body.name, email: req.body.email })),
  roleRule('role', ['student', 'teacher']),
  body('inviteCode').optional().isString().isLength({ max: 100 }),
];
export const loginRules = [
  body('email').isString().trim().toLowerCase().isEmail().withMessage('Email and password are required.'),
  body('password').isString().notEmpty().withMessage('Email and password are required.').isLength({ max: 200 }),
];
export const googleRules = [
  body('credential').isString().withMessage('Google sign-in failed. Please try again.').bail().isLength({ min: 20, max: 4000 }),
  roleRule('role', ['student', 'teacher']),
  body('inviteCode').optional().isString().isLength({ max: 100 }),
];
export const profileRules = [
  body('name').optional().isString().bail().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2 to 60 characters.'),
  body('preferences').optional().isObject().withMessage('Preferences must be an object.'),
  body('preferences.fontSize').optional().isInt({ min: 16, max: 72 }).withMessage('Text size must be between 16 and 72.').toInt(),
  body('preferences.highContrast').optional().isBoolean().withMessage('High contrast must be true or false.').toBoolean(),
  body('preferences.language').optional().isString().isLength({ min: 2, max: 10 }).withMessage('Invalid language.'),
];
export const changePasswordRules = [
  body('currentPassword').isString().withMessage('Current password is incorrect.').notEmpty().withMessage('Current password is incorrect.'),
  strongPassword('newPassword', (req) => ({ name: req.user.name, email: req.user.email })),
];
