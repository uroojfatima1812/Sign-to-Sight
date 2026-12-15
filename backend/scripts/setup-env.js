// Creates backend/.env from .env.example with a freshly generated JWT secret (never overwrites).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, '.env');
if (fs.existsSync(target)) {
  console.log('backend/.env already exists - nothing changed.');
  process.exit(0);
}
const text = fs.readFileSync(path.join(root, '.env.example'), 'utf8').replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(48).toString('hex')}`);
fs.writeFileSync(target, text, { mode: 0o600 });
console.log('Created backend/.env with a new random JWT_SECRET. Review MONGO_URI and CLIENT_URLS.');
