// Rate limits (manual section 8.6)
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const make = ({ windowMs, limit, message, ...rest }) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, skip: () => env.isTest, message: { message, code: 'RATE_LIMITED' }, ...rest });

export const apiLimiter = make({ windowMs: 15 * 60 * 1000, limit: env.rateLimitMax, message: 'Too many requests. Please slow down and try again shortly.' });
export const loginLimiter = make({ windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true, message: 'Too many login attempts. Try again in 15 minutes.' });
export const registerLimiter = make({ windowMs: 60 * 60 * 1000, limit: 20, message: 'Too many sign-ups from this network. Try again later.' });
export const translateLimiter = make({ windowMs: 60 * 1000, limit: 60, message: 'Too many translation requests. Please wait a moment.' });
export const reportLimiter = make({ windowMs: 60 * 1000, limit: 40, message: 'Too many reports.' });
export const joinLimiter = make({ windowMs: 15 * 60 * 1000, limit: 20, message: 'Too many class-code attempts. Try again in 15 minutes.' });
