import Lecture from '../models/Lecture.js';
import LectureView from '../models/LectureView.js';
import { serializeLecture } from '../utils/serializers.js';

// Lectures this person can read in "shared" lists
// Students see lectures shared with students; teachers also see ones an admin shared with teachers
export async function sharedFilterFor(user) {
  if (user.role === 'student') return { isShared: true };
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

