import Lecture from '../models/Lecture.js';
import LectureView from '../models/LectureView.js';
import Note from '../models/Note.js';
import Enrollment from '../models/Enrollment.js';
import { serializeLecture } from '../utils/serializers.js';

// Lectures this person can read in "shared" lists
// Ids of the classes a student has joined (null for other roles)
export async function enrolledCourseIds(user) {
  if (user.role !== 'student') return null;
  const rows = await Enrollment.find({ user: user._id }).select('course').lean();
  return new Set(rows.map((r) => String(r.course)));
}

// Students see lectures shared to everyone, plus lectures shared to a class they joined
export async function sharedFilterFor(user) {
  if (user.role === 'student') {
    const ids = [...(await enrolledCourseIds(user))];
    return { isShared: true, $or: [{ course: null }, { course: { $in: ids } }] };
  }
  return { $or: [{ isShared: true }, { sharedWithTeachers: true }] };
}

// Adds isNew (never opened by this person) to serialized lectures
export async function withViewState(user, lectures) {
  if (!lectures.length) return [];
  const views = await LectureView.find({ user: user._id, lecture: { $in: lectures.map((l) => l._id) } }).select('lecture').lean();
  const seen = new Set(views.map((v) => String(v.lecture)));
  return lectures.map((l) => ({ ...serializeLecture(l), isNew: !seen.has(String(l._id)) }));
}

export async function markOpened(user, lectureId) {
  await LectureView.updateOne({ user: user._id, lecture: lectureId }, { $set: { lastOpenedAt: new Date() } }, { upsert: true });
}

// Numbers and shortcuts for the student home page
export async function summary(user) {
  const filter = await sharedFilterFor(user);
  const populate = [{ path: 'user', select: 'name role' }, { path: 'course', select: 'name' }];
  const [available, notes, views, latest] = await Promise.all([
    Lecture.find(filter).select('_id').lean(),
    Note.countDocuments({ user: user._id }),
    LectureView.find({ user: user._id }).sort({ lastOpenedAt: -1 }).limit(20).lean(),
    Lecture.find(filter).sort({ createdAt: -1, _id: -1 }).limit(3).populate(populate).lean(),
  ]);
  const availableIds = new Set(available.map((l) => String(l._id)));
  const openedIds = await LectureView.find({ user: user._id, lecture: { $in: [...availableIds] } }).distinct('lecture');
  const recentIds = views.filter((v) => availableIds.has(String(v.lecture))).slice(0, 3);
  const recentLectures = recentIds.length ? await Lecture.find({ _id: { $in: recentIds.map((v) => v.lecture) } }).populate(populate).lean() : [];
  const byId = new Map(recentLectures.map((l) => [String(l._id), l]));
  const continueReading = recentIds.map((v) => ({ ...serializeLecture(byId.get(String(v.lecture))), lastOpenedAt: v.lastOpenedAt })).filter((l) => l._id);
  return {
    totals: { available: available.length, unread: available.length - openedIds.length, notes },
    continueReading,
    latest: await withViewState(user, latest),
  };
}
