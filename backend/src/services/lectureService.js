import Lecture from '../models/Lecture.js';
import Caption from '../models/Caption.js';
import { ApiError } from '../utils/ApiError.js';
import { containsRegex, countWords } from '../utils/helpers.js';
import { parseListQuery, findPaginated, TEXT_COLLATION } from '../utils/pagination.js';
import { serializeLecture, serializeCaption } from '../utils/serializers.js';
import { tr } from '../utils/i18n.js';
import { logActivity } from './logService.js';
import Note from '../models/Note.js';
import LectureView from '../models/LectureView.js';
import Course from '../models/Course.js';
import Question from '../models/Question.js';
import { withViewState, markOpened, sharedFilterFor, enrolledCourseIds } from './studentService.js';
import { notify, activeUserIds } from './notificationService.js';
import Enrollment from '../models/Enrollment.js';

const LECTURE_SORT = ['createdAt', 'title', 'wordCount', 'captionCount'];
const MAX_CAPTIONS = 5000;
const isOwnerOf = (user, lecture) => String(lecture.user?._id ?? lecture.user) === String(user._id);

// Who may read a lecture: owner, any admin, anyone once shared with students, teachers when shared with teachers
// Students also need to be in the lecture's class (when it has one): pass the ids from enrolledCourseIds().
export const canViewLecture = (user, lecture, enrolled = null) => {
  if (isOwnerOf(user, lecture) || user.role === 'admin') return true;
  if (user.role === 'student') {
    const course = lecture.course?._id ?? lecture.course;
    return !!lecture.isShared && (!course || !!enrolled?.has(String(course)));
  }
  return !!lecture.isShared || (user.role === 'teacher' && !!lecture.sharedWithTeachers);
};

// A lecture can be put in one of the teacher's own classes (admins: any). null removes it from a class.
async function resolveCourse(user, courseId) {
  if (!courseId) return null;
  const course = await Course.findById(courseId).lean();
  if (!course) throw new ApiError(404, 'Class not found.');
  if (String(course.owner) !== String(user._id) && user.role !== 'admin') throw new ApiError(403, 'You can only use your own classes.');
  return course._id;
}
const COURSE_POPULATE = { path: 'course', select: 'name' };

async function loadViewable(user, id, { populate = false } = {}) {
  let query = Lecture.findById(id);
  if (populate) query = query.populate('user', 'name role').populate(COURSE_POPULATE);
  const lecture = await query.lean();
  if (!lecture) throw new ApiError(404, 'Lecture not found.');
  if (!canViewLecture(user, lecture, await enrolledCourseIds(user))) throw new ApiError(403, 'You do not have access to this lecture.');
  return lecture;
}

export async function listMine(user, query) {
  const list = parseListQuery(query, { allowedSortFields: LECTURE_SORT, defaultLimit: 9 });
  const filter = { user: user._id };
  const rx = containsRegex(query.q);
  if (rx) filter.title = rx;
  if (query.course) filter.course = String(query.course);
  const [{ items, pagination }, agg] = await Promise.all([
    findPaginated(Lecture, filter, list, { collation: TEXT_COLLATION, populate: COURSE_POPULATE }),
    Lecture.aggregate([{ $match: { user: user._id } }, { $group: { _id: null, lectures: { $sum: 1 }, words: { $sum: '$wordCount' } } }]),
  ]);
  return { items: items.map((l) => serializeLecture(l)), pagination, summary: agg[0] ? { lectures: agg[0].lectures, words: agg[0].words } : { lectures: 0, words: 0 } };
}

export async function listShared(user, query) {
  const list = parseListQuery(query, { allowedSortFields: LECTURE_SORT, defaultLimit: 9 });
  const filter = await sharedFilterFor(user);
  const rx = containsRegex(query.q);
  if (rx) filter.title = rx;
  if (query.course) filter.course = String(query.course);
  const { items, pagination } = await findPaginated(Lecture, filter, list, { populate: [{ path: 'user', select: 'name role' }, COURSE_POPULATE], collation: TEXT_COLLATION });
  return { items: await withViewState(user, items), pagination };
}

export async function listAll(query) {
  const list = parseListQuery(query, { allowedSortFields: LECTURE_SORT, defaultLimit: 8 });
  const filter = {};
  const rx = containsRegex(query.q);
  if (rx) filter.title = rx;
  const { items, pagination } = await findPaginated(Lecture, filter, list, { populate: { path: 'user', select: 'name email role' }, collation: TEXT_COLLATION });
  return { items: items.map((l) => serializeLecture(l, { email: true })), pagination };
}

export async function create(user, { title, subject, language, captions, course }) {
  const courseId = await resolveCourse(user, course);
  const clean = captions.slice(0, MAX_CAPTIONS).map((c) => ({
    recognizedText: String(c.text || '').trim().slice(0, 2000),
    translation: String(c.translation || '').slice(0, 4000),
    timestamp: c.time && !Number.isNaN(new Date(c.time).getTime()) ? new Date(c.time) : new Date(),
  })).filter((c) => c.recognizedText);
  if (!clean.length) throw new ApiError(422, 'There are no captions to save yet.');
  const lecture = await Lecture.create({
    user: user._id, title, subject: subject || '', language: language || 'en-US', course: courseId,
    captionCount: clean.length, wordCount: clean.reduce((n, c) => n + countWords(c.recognizedText), 0),
  });
  await Caption.insertMany(clean.map((c) => ({ ...c, lecture: lecture._id })));
  await logActivity(user, 'LECTURE_SAVED', `"${lecture.title}" (${clean.length} captions)`);
  return serializeLecture(lecture);
}

export async function getOne(user, id) {
  const lecture = await loadViewable(user, id, { populate: true });
  await markOpened(user, lecture._id);
  return { lecture: serializeLecture(lecture), isOwner: isOwnerOf(user, lecture) };
}

export async function getCaptions(user, id, query) {
  await loadViewable(user, id);
  const list = parseListQuery(query, { allowedSortFields: ['timestamp'], defaultSortBy: 'timestamp', defaultOrder: 'asc', defaultLimit: 50, maxLimit: 200 });
  const filter = { lecture: id };
  const rx = containsRegex(query.q);
  if (rx) filter.$or = [{ recognizedText: rx }, { translation: rx }];
  const { items, pagination } = await findPaginated(Caption, filter, list);
  // Mark the captions this person bookmarked, so the reader can show the filled bookmark and the note
  const notes = await Note.find({ user: user._id, caption: { $in: items.map((c) => c._id) } }).select('caption text').lean();
  const noteByCaption = new Map(notes.map((n) => [String(n.caption), n]));
  return {
    items: items.map((c) => {
      const n = noteByCaption.get(String(c._id));
      return { ...serializeCaption(c), note: n ? { _id: String(n._id), text: n.text || '' } : null };
    }),
    pagination,
  };
}

// Plain-text transcript for the Download button (every caption, not just one page)
export async function getTranscript(user, id) {
  const lecture = await loadViewable(user, id, { populate: true });
  const captions = await Caption.find({ lecture: id }).sort({ timestamp: 1, _id: 1 }).limit(MAX_CAPTIONS).lean();
  const lines = captions.map((c) => `[${new Date(c.timestamp).toISOString().slice(11, 19)}] ${c.recognizedText}${c.translation ? `\n   -> ${c.translation}` : ''}`);
  return { title: lecture.title, text: `${lecture.title}\n${lecture.user?.name || ''} - ${new Date(lecture.createdAt).toISOString().slice(0, 10)}\n\n${lines.join('\n')}\n` };
}

export async function rename(user, id, { title, subject, course }) {
  const lecture = await Lecture.findOne({ _id: id, user: user._id });
  if (!lecture) throw new ApiError(404, 'Lecture not found.');
  if (title !== undefined) lecture.title = title;
  if (subject !== undefined) lecture.subject = subject;
  if (course !== undefined) lecture.course = await resolveCourse(user, course);
  await lecture.save();
  await lecture.populate(COURSE_POPULATE);
  return serializeLecture(lecture);
}

// Tell the people who can now read the lecture (its class when it has one, otherwise every student)
async function notifyShared(user, lecture, audience) {
  const data = { teacher: user.name, lecture: lecture.title };
  if (audience === 'teachers') {
    return notify(await activeUserIds({ role: 'teacher', _id: { $ne: user._id } }), { type: 'lecture_shared_teachers', lecture: lecture._id, data });
  }
  const ids = lecture.course
    ? (await Enrollment.find({ course: lecture.course }).select('user').lean()).map((e) => e.user)
    : await activeUserIds({ role: 'student' });
  return notify(ids, { type: 'lecture_shared', lecture: lecture._id, data });
}

// audience 'students': a teacher can publish their own lectures, or ones an admin shared with teachers; admins any.
// audience 'teachers': admins only (admin -> teachers, then the teacher shares onward to students).
export async function toggleShare(user, id, audience, ctx) {
  const lecture = await Lecture.findById(id);
  if (!lecture) throw new ApiError(404, 'Lecture not found.');
  const isAdmin = user.role === 'admin';
  if (audience === 'teachers' && !isAdmin) throw new ApiError(403, tr(ctx, 'SHARE_TEACHERS_ADMIN_ONLY'));
  if (!isAdmin && !isOwnerOf(user, lecture) && !lecture.sharedWithTeachers) throw new ApiError(404, 'Lecture not found.');
  if (audience === 'teachers') lecture.sharedWithTeachers = !lecture.sharedWithTeachers;
  else lecture.isShared = !lecture.isShared;
  await lecture.save();
  const on = audience === 'teachers' ? lecture.sharedWithTeachers : lecture.isShared;
  await logActivity(user, `LECTURE_${on ? '' : 'UN'}SHARED_${audience.toUpperCase()}`, `"${lecture.title}"`);
  if (on) await notifyShared(user, lecture, audience);
  await lecture.populate(COURSE_POPULATE);
  return serializeLecture(lecture);
}

export async function remove(user, id) {
  const lecture = await Lecture.findById(id);
  if (!lecture) throw new ApiError(404, 'Lecture not found.');
  if (!isOwnerOf(user, lecture) && user.role !== 'admin') throw new ApiError(403, 'You can only delete your own lectures.');
  await Caption.deleteMany({ lecture: lecture._id });
  await Note.deleteMany({ lecture: lecture._id });
  await LectureView.deleteMany({ lecture: lecture._id });
  await Question.deleteMany({ lecture: lecture._id });
  await lecture.deleteOne();
  await logActivity(user, user.role === 'admin' && !isOwnerOf(user, lecture) ? 'ADMIN_DELETE_LECTURE' : 'LECTURE_DELETED', `"${lecture.title}"`);
}
