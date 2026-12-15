// Runs express-validator rules; failures become one 422: { message, code, errors: [{ field, message }] }
import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

export const validate = (rules) => [
  ...rules,
  (req, _res, next) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const errors = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: String(e.msg) }));
    next(new ApiError(422, errors[0].message, { code: 'VALIDATION_ERROR', errors }));
  },
];
