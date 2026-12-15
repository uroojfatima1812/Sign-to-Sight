// Seeds the database.
//   Development: npm run seed -> demo accounts (admin / teacher / student), a sample lecture.
//   Production:  npm run seed -> only ONE admin if SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are set.
//                Demo accounts with public passwords are created in production only when ALLOW_DEMO_SEED=true.
// Safe to run again: existing accounts are never overwritten.
import 'dotenv/config';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import User from './models/User.js';
import Lecture from './models/Lecture.js';
import Caption from './models/Caption.js';
import { passwordError } from './utils/password.js';

const demoAllowed = !env.isProduction || process.env.ALLOW_DEMO_SEED === 'true';
const demoAccounts = [
  { name: 'System Admin', email: 'admin@soundtosight.com', password: 'Admin@123', role: 'admin' },
  { name: 'Sir Fahad Qasim', email: 'teacher@soundtosight.com', password: 'Teacher@123', role: 'teacher' },
  { name: 'Urooj Fatima', email: 'student@soundtosight.com', password: 'Student@123', role: 'student' },
];
function buildAccounts() {
  if (demoAllowed) return demoAccounts;
  const email = (process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || '';
  if (!email || !password) return [];
  const name = process.env.SEED_ADMIN_NAME || 'System Admin';
  const weak = passwordError(password, { name, email });
  if (weak) throw new Error(`SEED_ADMIN_PASSWORD is too weak: ${weak.message}`);
  return [{ name, email, password, role: 'admin' }];
}

(async () => {
  const accounts = buildAccounts();
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
  const made = {};
  for (const a of accounts) {
    let u = await User.findOne({ email: a.email });
    if (!u) u = await User.create(a);
    made[a.role] = u;
  }
  if (!accounts.length) console.log('No accounts created (production without SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD).');

  if (demoAllowed && made.teacher && made.student && !(await Lecture.countDocuments())) {
    const lines = [
      'Good morning everyone, today we will start with React hooks.',
      'The useState hook lets a component remember a value between renders.',
      'The useEffect hook runs code after the component has rendered.',
      'Please open your editors and try the counter example.',
    ];
    const lec = await Lecture.create({ user: made.teacher._id, title: 'Full Stack Development - React Hooks', subject: 'CS301L', isShared: true, captionCount: lines.length, wordCount: lines.join(' ').split(' ').length });
    await Caption.insertMany(lines.map((t, i) => ({ lecture: lec._id, recognizedText: t, timestamp: new Date(Date.now() + i * 4000) })));
  }

  if (accounts.length) {
    console.log('Seed complete. Accounts:');
    accounts.forEach((a) => console.log(`  ${a.role.padEnd(8)} ${a.email}${demoAllowed ? `  /  ${a.password}` : ''}`));
  }
  await mongoose.disconnect();
})().catch(async (e) => {
  console.error(e.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
