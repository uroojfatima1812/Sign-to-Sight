// Admin user management
import User from '../models/User.js';
import Lecture from '../models/Lecture.js';
import Caption from '../models/Caption.js';
import Question from '../models/Question.js';
import Notification from '../models/Notification.js';
import { removeUserLinks } from './courseService.js';
import Note from '../models/Note.js';
import LectureView from '../models/LectureView.js';
import Feedback from '../models/Feedback.js';
import { ApiError } from '../utils/ApiError.js';
import { containsRegex } from '../utils/helpers.js';
import { parseListQuery, findPaginated, TEXT_COLLATION } from '../utils/pagination.js';
import { passwordError } from '../utils/password.js';
import { serializeUser } from '../utils/serializers.js';
import { logActivity } from './logService.js';

const SORT_FIELDS = ['createdAt', 'name', 'email', 'role', 'status', 'lastLogin'];

export async function listUsers(query) {
  const list = parseListQuery(query, { allowedSortFields: SORT_FIELDS, defaultLimit: 8 });
  const filter = {};
  if (['student', 'teacher', 'admin'].includes(query.role)) filter.role = query.role;
  if (['active', 'blocked'].includes(query.status)) filter.status = query.status;
  const rx = containsRegex(query.q);
  if (rx) filter.$or = [{ name: rx }, { email: rx }];
  const { items, pagination } = await findPaginated(User, filter, list, { collation: TEXT_COLLATION });
  return { items: items.map(serializeUser), pagination };
}

export async function createUser(actor, { name, email, password, role }) {
  if (await User.exists({ email })) throw new ApiError(409, 'That email address is already registered.');
  const user = await User.create({ name, email, password, role });
  await logActivity(actor, 'ADMIN_CREATE_USER', `${user.email} as ${role}`);
  return serializeUser(user);
}

export async function updateUser(actor, id, { name, role, status, password }, ctx) {
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (String(user._id) === String(actor._id) && ((role && role !== 'admin') || status === 'blocked')) throw new ApiError(400, 'You cannot demote or block your own admin account.');
  if (name !== undefined) user.name = name;
  if (role) user.role = role;
  if (status) user.status = status;
  if (password) {
    const weak = passwordError(password, { name: user.name, email: user.email }, ctx.lang);
    if (weak) throw new ApiError(422, weak.message, { code: weak.code, failed: weak.failed });
    user.password = password;
  }
  await user.save();
  await logActivity(actor, 'ADMIN_UPDATE_USER', `${user.email} -> role: ${user.role}, status: ${user.status}`);
  return serializeUser(user);
}

export async function deleteUser(actor, id) {
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (String(user._id) === String(actor._id)) throw new ApiError(400, 'You cannot delete your own account.');
  const lectureIds = (await Lecture.find({ user: user._id }).select('_id').lean()).map((l) => l._id);
  await Caption.deleteMany({ lecture: { $in: lectureIds } });
  await Note.deleteMany({ $or: [{ user: user._id }, { lecture: { $in: lectureIds } }] });
  await LectureView.deleteMany({ $or: [{ user: user._id }, { lecture: { $in: lectureIds } }] });
  await Lecture.deleteMany({ user: user._id });
  await Feedback.deleteMany({ user: user._id });
  await Question.deleteMany({ $or: [{ student: user._id }, { teacher: user._id }, { lecture: { $in: lectureIds } }] });
  await Notification.deleteMany({ $or: [{ user: user._id }, { lecture: { $in: lectureIds } }] });
  await removeUserLinks(user._id);
  await user.deleteOne();
  await logActivity(actor, 'ADMIN_DELETE_USER', user.email);
}
