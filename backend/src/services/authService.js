import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { tr } from '../utils/i18n.js';
import { safeEqual } from '../utils/helpers.js';
import { serializeUser } from '../utils/serializers.js';
import { logActivity } from './logService.js';
import { signToken } from './tokenService.js';
import { verifyGoogleCredential } from './googleAuthService.js';

// ctx = { lang } so messages follow the language the person is using
const teacherCodeOk = (code) => !env.teacherInviteCode || (typeof code === 'string' && safeEqual(code.trim(), env.teacherInviteCode));
const authResult = (user) => ({ token: signToken(user), user: serializeUser(user) });
let dummyHash;
const getDummyHash = () => (dummyHash ||= bcrypt.hashSync('not-a-real-password', env.bcryptRounds));

export const getAuthConfig = () => ({ googleClientId: env.googleClientId || null, teacherCodeRequired: !!env.teacherInviteCode });

export async function register({ name, email, password, role, inviteCode }, ctx) {
  const safeRole = role === 'teacher' ? 'teacher' : 'student'; // admins are created by admins only
  if (safeRole === 'teacher' && !teacherCodeOk(inviteCode)) throw new ApiError(403, tr(ctx, 'TEACHER_CODE_REQUIRED'));
  if (await User.exists({ email })) throw new ApiError(409, 'That email address is already registered.');
  const user = await User.create({ name, email, password, role: safeRole });
  await logActivity(user, 'REGISTER', `New ${safeRole} account: ${user.email}`);
  return authResult(user);
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  // Unknown e-mails are compared against a dummy hash so response time does not reveal which accounts exist
  const ok = user ? await user.comparePassword(password) : (await bcrypt.compare(String(password), getDummyHash()), false);
  if (!user || !ok) throw new ApiError(401, 'Incorrect email or password.');
  if (user.status === 'blocked') throw new ApiError(403, 'Your account has been blocked by an administrator.');
  user.lastLogin = new Date();
  await user.save();
  await logActivity(user, 'LOGIN', `${user.role} logged in`);
  return authResult(user);
}

export async function loginWithGoogle({ credential, role, inviteCode }, ctx) {
  const info = await verifyGoogleCredential(credential, ctx);
  const email = String(info.email).toLowerCase();
  let user = await User.findOne({ email });
  if (user) {
    if (user.status === 'blocked') throw new ApiError(403, 'Your account has been blocked by an administrator.');
    if (!user.googleId) user.googleId = info.sub;
  } else {
    const newRole = role === 'teacher' ? 'teacher' : 'student';
    if (newRole === 'teacher' && !teacherCodeOk(inviteCode)) throw new ApiError(403, tr(ctx, 'TEACHER_CODE_REQUIRED'));
    const name = String(info.name || email.split('@')[0]).trim().slice(0, 60);
    user = new User({ name: name.length >= 2 ? name : name.padEnd(2, '_'), email, role: newRole, authProvider: 'google', googleId: info.sub, password: crypto.randomBytes(32).toString('hex') });
    await logActivity(user, 'REGISTER', `New ${newRole} account via Google: ${email}`);
  }
  user.lastLogin = new Date();
  await user.save();
  await logActivity(user, 'LOGIN', `${user.role} logged in with Google`);
  return authResult(user);
}

export async function updateProfile(user, { name, preferences }) {
  if (name !== undefined) user.name = name;
  if (preferences) {
    if (preferences.fontSize !== undefined) user.preferences.fontSize = preferences.fontSize;
    if (preferences.highContrast !== undefined) user.preferences.highContrast = preferences.highContrast;
    if (preferences.language) user.preferences.language = preferences.language;
  }
  await user.save();
  return serializeUser(user);
}

export async function changePassword(userId, { currentPassword, newPassword }, ctx) {
  const user = await User.findById(userId).select('+password');
  if (!(await user.comparePassword(currentPassword || ''))) throw new ApiError(401, 'Current password is incorrect.');
  if (await user.comparePassword(newPassword)) throw new ApiError(422, tr(ctx, 'PASSWORD_SAME'));
  user.password = newPassword;
  await user.save(); // records passwordChangedAt, which signs out every older token
  await logActivity(user, 'PASSWORD_CHANGE', 'User changed their password');
  return { token: signToken(user) }; // fresh token keeps this device signed in
}
