import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { tr } from '../utils/i18n.js';

// Authentication: verifies the JWT and loads the user (manual section 8.4)
export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw new ApiError(401, tr(req, 'LOGIN_REQUIRED'), { code: 'LOGIN_REQUIRED' });
  let decoded;
  try {
    decoded = jwt.verify(header.slice(7), env.jwtSecret);
  } catch {
    throw new ApiError(401, tr(req, 'SESSION_EXPIRED'), { code: 'SESSION_EXPIRED' });
  }
  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'This account no longer exists.', { code: 'NO_ACCOUNT' });
  if (user.status === 'blocked') throw new ApiError(403, 'Your account has been blocked by an administrator.', { code: 'BLOCKED' });
  // A password change signs the user out everywhere else
  if ((decoded.pca || 0) !== (user.passwordChangedAt ? user.passwordChangedAt.getTime() : 0)) {
    throw new ApiError(401, tr(req, 'SESSION_EXPIRED'), { code: 'SESSION_EXPIRED' });
  }
  req.user = user;
  next();
});

// Authorization: restricts a route to roles. The last argument may be a message key from utils/i18n.js.
export const authorize = (...args) => {
  const last = args[args.length - 1];
  const key = typeof last === 'string' && /^[A-Z_]+$/.test(last) ? args.pop() : 'NO_PERMISSION';
  const roles = args;
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(new ApiError(403, tr(req, key), { code: 'ROLE_FORBIDDEN', requiredRoles: roles }));
    next();
  };
};
