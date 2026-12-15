// One place that reads and validates environment variables (manual section 3.3).
import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const list = (v) => String(v || '').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
const words = (v) => String(v || '').split(/\s+/).filter(Boolean);
const int = (v, d) => (Number.isFinite(Number.parseInt(v, 10)) ? Number.parseInt(v, 10) : d);
const bool = (v, d = false) => (v === undefined || v === '' ? d : ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase()));

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const rawSecret = process.env.JWT_SECRET || '';
const secretLooksFake = !rawSecret || ['replace_with', 'change_this', 'add_a_secure', 'your_'].some((p) => rawSecret.toLowerCase().includes(p));
const jwtSecret = secretLooksFake && !isProduction ? crypto.randomBytes(48).toString('hex') : rawSecret;
const distDir = process.env.FRONTEND_DIST ? path.resolve(process.env.FRONTEND_DIST) : path.join(PROJECT_ROOT, 'frontend', 'dist');

const clientUrls = list(process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:5173');
if (!isProduction) clientUrls.forEach((u) => u.includes('localhost') && clientUrls.push(u.replace('localhost', '127.0.0.1')));

const trustRaw = String(process.env.TRUST_PROXY ?? '0').toLowerCase();
const trustProxy = trustRaw === 'true' ? true : /^\d+$/.test(trustRaw) ? Number(trustRaw) : false;

export const env = Object.freeze({
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  port: int(process.env.PORT, 5000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sound_to_sight',
  jwtSecret,
  jwtSecretIsFake: secretLooksFake,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: [...new Set(clientUrls)],
  trustProxy: trustProxy === 0 ? false : trustProxy,
  frontendDist: distDir,
  serveFrontend: bool(process.env.SERVE_FRONTEND, fs.existsSync(path.join(distDir, 'index.html'))),
  bcryptRounds: Math.min(Math.max(int(process.env.BCRYPT_ROUNDS, 12), 8), 15),
  rateLimitMax: int(process.env.RATE_LIMIT_MAX, 1000),
  cspConnectExtra: words(process.env.CSP_CONNECT_EXTRA),
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  teacherInviteCode: process.env.TEACHER_INVITE_CODE || '',
});

export function checkEnv() {
  const errors = [];
  const warnings = [];
  if (isProduction) {
    if (env.jwtSecretIsFake) errors.push('JWT_SECRET is missing or still a placeholder. Set a long random value (run "npm run setup").');
    else if (env.jwtSecret.length < 32) errors.push('JWT_SECRET must be at least 32 characters in production.');
    if (!process.env.MONGO_URI) errors.push('MONGO_URI must be set in production.');
    if (!process.env.CLIENT_URLS && !process.env.CLIENT_URL && !env.serveFrontend) warnings.push('CLIENT_URLS is not set: only http://localhost:5173 is allowed by CORS.');
  } else if (env.jwtSecretIsFake) {
    warnings.push('JWT_SECRET is not set. Using a temporary random secret: everyone is logged out on restart. Run "npm run setup" once.');
  }
  return { errors, warnings };
}
