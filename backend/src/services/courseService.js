import crypto from 'node:crypto';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Lecture from '../models/Lecture.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { containsRegex } from '../utils/helpers.js';
import { parseListQuery, findPaginated, buildPagination, TEXT_COLLATION } from '../utils/pagination.js';
import { serializeCourse } from '../utils/serializers.js';
import { logActivity } from './logService.js';
import { notify } from './notificationService.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid mix-ups
const newCode = () => Array.from(crypto.randomBytes(6), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
const isOwner = (user, course) => String(course.owner?._id ?? course.owner) === String(user._id);

async function createWithCode(data) {
  for (let i = 0; i < 6; i += 1) {
    try { return await Course.create({ ...data, joinCode: newCode() }); }
    catch (e) { if (e.code !== 11000) throw e; }
  }
  throw new ApiError(500, 'Could not create a class code. Please try again.');
}

async function counts(courseIds) {
  const [members, lectures] = await Promise.all([
    Enrollment.aggregate([{ $match: { course: { $in: courseIds } } }, { $group: { _id: '$course', n: { $sum: 1 } } }]),
    Lecture.aggregate([{ $match: { course: { $in: courseIds } } }, { $group: { _id: '$course', n: { $sum: 1 } } }]),
  ]);
  const m = new Map(members.map((r) => [String(r._id), r.n]));
  const l = new Map(lectures.map((r) => [String(r._id), r.n]));
  return (id) => ({ memberCount: m.get(String(id)) || 0, lectureCount: l.get(String(id)) || 0 });
}

export async function create(user, { name, subject }) {
  const course = await createWithCode({ name, subject: subject || '', owner: user._id });
  await logActivity(user, 'CLASS_CREATED', `"${course.name}"`);
  return serializeCourse(course, { code: true, extra: { memberCount: 0, lectureCount: 0 } });
}

export async function listMine(user, query) {
  const list = parseListQuery(query, { allowedSortFields: ['createdAt', 'name'], defaultLimit: 12, maxLimit: 50 });
  const filter = user.role === 'admin' && query.all === 'true' ? {} : { owner: user._id };
  const rx = containsRegex(query.q);
  if (rx) filter.name = rx;
  const { items, pagination } = await findPaginated(Course, filter, list, { collation: TEXT_COLLATION, populate: { path: 'owner', select: 'name role' } });
  const get = await counts(items.map((c) => c._id));
  return { items: items.map((c) => serializeCourse(c, { code: true, extra: get(c._id) })), pagination };
}

async function loadOwned(user, id) {
  const course = await Course.findById(id).populate('owner', 'name role');
  if (!course) throw new ApiError(404, 'Class not found.');
  if (!isOwner(user, course) && user.role !== 'admin') throw new ApiError(403, 'You can only manage your own classes.');
  return course;
}

export async function rename(user, id, { name, subject }) {
  const course = await loadOwned(user, id);
  if (name !== undefined) course.name = name;
  if (subject !== undefined) course.subject = subject;
  await course.save();
  return serializeCourse(course, { code: true });
}
export async function regenerateCode(user, id) {
  const course = await loadOwned(user, id);
  for (let i = 0; i < 6; i += 1) {
    course.joinCode = newCode();
    try { await course.save(); return serializeCourse(course, { code: true }); }
    catch (e) { if (e.code !== 11000) throw e; }
  }
  throw new ApiError(500, 'Could not create a class code. Please try again.');
}
export async function remove(user, id) {
  const course = await loadOwned(user, id);
  // Lectures of a deleted class go back to private so they are not suddenly shown to every student
  await Lecture.updateMany({ course: course._id }, { $set: { course: null, isShared: false } });
  await Enrollment.deleteMany({ course: course._id });
  await course.deleteOne();
  await logActivity(user, 'CLASS_DELETED', `"${course.name}"`);
}
export async function members(user, id, query) {
  const course = await loadOwned(user, id);
  const list = parseListQuery(query, { allowedSortFields: ['createdAt'], defaultSortBy: 'createdAt', defaultOrder: 'desc', defaultLimit: 20, maxLimit: 100 });
  const filter = { course: course._id };
  const [rows, total] = await Promise.all([
    Enrollment.find(filter).sort(list.sort).skip(list.skip).limit(list.limit).populate('user', 'name email').lean(),
    Enrollment.countDocuments(filter),
  ]);
  return { items: rows.filter((r) => r.user).map((r) => ({ _id: String(r.user._id), name: r.user.name, email: r.user.email, joinedAt: r.createdAt })), pagination: buildPagination({ page: list.page, limit: list.limit, total }) };
}

// ---- student side ----
export async function join(user, code) {
  const course = await Course.findOne({ joinCode: String(code).trim().toUpperCase() }).populate('owner', 'name role');
  if (!course) throw new ApiError(404, 'No class has that code. Check it and try again.', { code: 'CLASS_NOT_FOUND' });
  const res = await Enrollment.updateOne({ course: course._id, user: user._id }, { $setOnInsert: { course: course._id, user: user._id } }, { upsert: true });
  if (res.upsertedCount) await notify([course.owner._id], { type: 'class_joined', data: { student: user.name, course: course.name } });
  return { course: serializeCourse(course), created: !!res.upsertedCount };
}
export async function listJoined(user) {
  const rows = await Enrollment.find({ user: user._id }).sort({ createdAt: -1 }).populate({ path: 'course', populate: { path: 'owner', select: 'name role' } }).lean();
  return rows.filter((r) => r.course).map((r) => serializeCourse(r.course));
}
export async function leave(user, courseId) {
  const res = await Enrollment.deleteOne({ course: courseId, user: user._id });
  if (!res.deletedCount) throw new ApiError(404, 'You are not in that class.');
}
export const removeUserLinks = async (userId) => {
  const owned = await Course.find({ owner: userId }).select('_id').lean();
  const ids = owned.map((c) => c._id);
  await Lecture.updateMany({ course: { $in: ids } }, { $set: { course: null, isShared: false } });
  await Enrollment.deleteMany({ $or: [{ user: userId }, { course: { $in: ids } }] });
  await Course.deleteMany({ owner: userId });
};
export const ownerName = async (id) => (await User.findById(id).select('name').lean())?.name;
