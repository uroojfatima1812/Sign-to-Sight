import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// "pca" = time of the last password change (0 if never). Older tokens carry a different value and are rejected.
export const signToken = (user) =>
  jwt.sign({ id: String(user._id), pca: user.passwordChangedAt ? user.passwordChangedAt.getTime() : 0 }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
