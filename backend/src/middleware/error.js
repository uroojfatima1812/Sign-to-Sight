// Centralised error handling (manual section 7.4). Unexpected errors are logged on the server only;
// clients never see stack traces, database details or internal paths.
import { env } from '../config/env.js';

export const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl.split('?')[0]}` });

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = 500;
  let message = 'An unexpected server error occurred.';
  let extra = {};
  if (err?.name === 'ApiError') ({ status, message, extra } = { status: err.status, message: err.message, extra: err.extra || {} });
  else if (err?.name === 'ValidationError') { status = 422; message = Object.values(err.errors || {}).map((e) => e.message).join(', ') || 'Invalid data.'; }
  else if (err?.name === 'CastError') { status = 400; message = 'Invalid ID supplied.'; }
  else if (err?.code === 11000) { status = 409; message = Object.keys(err.keyPattern || {})[0] === 'email' ? 'That email address is already registered.' : 'That value already exists.'; }
  else if (err?.type === 'entity.too.large') { status = 413; message = 'The request is too large.'; }
  else if (err?.type === 'entity.parse.failed') { status = 400; message = 'The request body is not valid JSON.'; }

  if (status >= 500 && !env.isTest) console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  res.status(status).json({ message, ...extra });
};
