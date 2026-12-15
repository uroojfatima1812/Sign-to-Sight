import Question from '../models/Question.js';
import Lecture from '../models/Lecture.js';
import Caption from '../models/Caption.js';
import { ApiError } from '../utils/ApiError.js';
import { containsRegex } from '../utils/helpers.js';
import { parseListQuery, findPaginated } from '../utils/pagination.js';
import { serializeQuestion } from '../utils/serializers.js';
import { canViewLecture } from './lectureService.js';
import { enrolledCourseIds } from './studentService.js';
import { notify } from './notificationService.js';

const POPULATE = [{ path: 'lecture', select: 'title' }, { path: 'student', select: 'name role' }, { path: 'teacher', select: 'name role' }];
const statusFilter = (status) => (status === 'open' ? { answeredAt: null } : status === 'answered' ? { answeredAt: { $ne: null } } : {});

function buildFilter(base, query) {
  const filter = { ...base, ...statusFilter(query.status) };
  const rx = containsRegex(query.q);
  if (rx) filter.$or = [{ text: rx }, { answer: rx }, { captionText: rx }];
  if (query.lecture) filter.lecture = String(query.lecture);
  return filter;
}

export async function ask(user, { lecture: lectureId, caption: captionId, text }) {
  const lecture = await Lecture.findById(lectureId).lean();
  if (!lecture) throw new ApiError(404, 'Lecture not found.');
  if (!canViewLecture(user, lecture, await enrolledCourseIds(user))) throw new ApiError(403, 'You do not have access to this lecture.');
  let captionText = '';
  if (captionId) {
    const caption = await Caption.findOne({ _id: captionId, lecture: lectureId }).lean();
    if (!caption) throw new ApiError(404, 'Caption not found.');
    captionText = caption.recognizedText;
  }
  const q = await Question.create({ lecture: lectureId, caption: captionId || null, captionText, student: user._id, teacher: lecture.user, text });
  await notify([lecture.user], { type: 'question_asked', lecture: lecture._id, question: q._id, data: { student: user.name, lecture: lecture.title } });
  return serializeQuestion(await q.populate(POPULATE));
}

export async function listMine(user, query) {
  const list = parseListQuery(query, { allowedSortFields: ['createdAt'], defaultLimit: 10, maxLimit: 50 });
  const { items, pagination } = await findPaginated(Question, buildFilter({ student: user._id }, query), list, { populate: POPULATE });
  return { items: items.map(serializeQuestion), pagination };
}
export async function removeMine(user, id) {
  const q = await Question.findOneAndDelete({ _id: id, student: user._id });
  if (!q) throw new ApiError(404, 'Question not found.');
}

// Teacher inbox (admins see every question)
export async function inbox(user, query) {
  const list = parseListQuery(query, { allowedSortFields: ['createdAt'], defaultLimit: 10, maxLimit: 50 });
  const base = user.role === 'admin' ? {} : { teacher: user._id };
  const { items, pagination } = await findPaginated(Question, buildFilter(base, query), list, { populate: POPULATE });
  const openCount = await Question.countDocuments({ ...base, answeredAt: null });
  return { items: items.map(serializeQuestion), pagination, open: openCount };
}
export async function answer(user, id, { answer: text }) {
  const q = await Question.findById(id);
  if (!q) throw new ApiError(404, 'Question not found.');
  if (String(q.teacher) !== String(user._id) && user.role !== 'admin') throw new ApiError(403, 'Only the lecture\'s teacher can answer this question.');
  q.answer = text;
  q.answeredAt = new Date();
  await q.save();
  const lecture = await Lecture.findById(q.lecture).select('title').lean();
  await notify([q.student], { type: 'question_answered', lecture: q.lecture, question: q._id, data: { teacher: user.name, lecture: lecture?.title || '' } });
  return serializeQuestion(await q.populate(POPULATE));
}
