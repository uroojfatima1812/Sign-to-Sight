// Seeds the database.
//   Development: npm run seed -> demo accounts (admin / teacher / student), a sample lecture, placeholder sign cards.
//   Production:  npm run seed -> only placeholder sign cards, plus ONE admin if SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are set.
//                Demo accounts with public passwords are created in production only when ALLOW_DEMO_SEED=true.
// Safe to run again: existing accounts and admin-uploaded sign images are never overwritten.
import 'dotenv/config';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import User from './models/User.js';
import Lecture from './models/Lecture.js';
import Caption from './models/Caption.js';
import Feedback from './models/Feedback.js';
import Sign from './models/Sign.js';
import { cards } from './data/signCards.js';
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

const wrap = (inner) => 'data:image/svg+xml;base64,' + Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16213f"/><stop offset="1" stop-color="#0a1022"/></linearGradient><linearGradient id="a" x1="0" x2="1"><stop offset="0" stop-color="#38e1ff"/><stop offset="1" stop-color="#ffcf4a"/></linearGradient></defs><rect width="240" height="240" rx="28" fill="url(#g)"/><rect x="1.5" y="1.5" width="237" height="237" rx="27" fill="none" stroke="url(#a)" stroke-opacity=".45" stroke-width="3"/>${inner}</svg>`
).toString('base64');
const shapes = {
  circle: '<circle cx="120" cy="120" r="78" fill="#38e1ff"/>',
  square: '<rect x="48" y="48" width="144" height="144" rx="14" fill="#ffcf4a"/>',
  triangle: '<polygon points="120,40 200,190 40,190" fill="#ff6b8b"/>',
};
const wordCard = (_word, picture) => {
  if (picture.startsWith('color:')) return wrap(`<circle cx="120" cy="120" r="80" fill="${picture.slice(6)}" stroke="#ffffff" stroke-opacity=".6" stroke-width="5"/>`);
  if (picture.startsWith('shape:')) return wrap(shapes[picture.slice(6)]);
  return wrap(`<text x="120" y="158" font-size="128" text-anchor="middle">${picture}</text>`);
};
const letterCard = (ch) => wrap(`<text x="120" y="160" font-size="140" font-family="Arial,sans-serif" font-weight="800" fill="url(#a)" text-anchor="middle">${ch.toUpperCase()}</text>`);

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
    await Feedback.create({ user: made.student._id, subject: 'Urdu captions please', message: 'It would help a lot to have Urdu translation enabled by default.', rating: 5 });
  }

  // Signs: add missing ones, refresh placeholder art, never touch admin-uploaded images
  const entries = [
    ...cards.map(([word, emoji, category, aliases]) => ({ word, category, aliases, image: wordCard(word, emoji) })),
    ...'abcdefghijklmnopqrstuvwxyz'.split('').map((ch) => ({ word: ch, category: 'Alphabet', aliases: [], image: letterCard(ch) })),
  ];
  let added = 0;
  for (const e of entries) {
    const existing = await Sign.findOne({ word: e.word });
    if (!existing) {
      await Sign.create({ ...e, isPlaceholder: true, createdBy: made.admin?._id });
      added++;
    } else if (existing.isPlaceholder !== false && existing.image.startsWith('data:image/svg+xml')) {
      existing.image = e.image;
      existing.isPlaceholder = true;
      if (!existing.aliases.length) existing.aliases = e.aliases;
      await existing.save();
    }
  }
  console.log(`Signs: ${added} added, ${entries.length} in the starter set (placeholders).`);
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
