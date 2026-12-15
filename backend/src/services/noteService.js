import Note from '../models/Note.js';
import Caption from '../models/Caption.js';
import Lecture from '../models/Lecture.js';
import { ApiError } from '../utils/ApiError.js';
import { containsRegex } from '../utils/helpers.js';
import { parseListQuery, findPaginated } from '../utils/pagination.js';
import { serializeNote } from '../utils/serializers.js';
import { canViewLecture } from './lectureService.js';
import { enrolledCourseIds } from './studentService.js';

const NOTE_SORT = ['createdAt', 'updatedAt'];

export async function list(user, query) {
  const list = parseListQuery(query, { allowedSortFields: NOTE_SORT, defaultLimit: 10, maxLimit: 200 });
  const filter = { user: user._id };
  if (query.lecture) filter.lecture = String(query.lecture);
  const rx = containsRegex(query.q);
  if (rx) filter.$or = [{ captionText: rx }, { text: rx }];
  const { items, pagination } = await findPaginated(Note, filter, list, { populate: { path: 'lecture', select: 'title subject user isShared sharedWithTeachers course' } });
  const enrolled = await enrolledCourseIds(user);
  return { items: items.map((n) => serializeNote(n, { accessible: !!n.lecture && canViewLecture(user, n.lecture, enrolled) })), pagination };
}

// Save (or update) the note on one caption. The person must be allowed to read the lecture.
export async function save(user, { lecture: lectureId, caption: captionId, text = '' }) {
  const lecture = await Lecture.findById(lectureId).lean();
  if (!lecture) throw new ApiError(404, 'Lecture not found.');
  if (!canViewLecture(user, lecture, await enrolledCourseIds(user))) throw new ApiError(403, 'You do not have access to this lecture.');
  const caption = await Caption.findOne({ _id: captionId, lecture: lectureId }).lean();
  if (!caption) throw new ApiError(404, 'Caption not found.');
  const existing = await Note.findOne({ user: user._id, caption: captionId });
  if (existing) {
    existing.text = text;
    await existing.save();
    return { note: serializeNote(existing), created: false };
  }
  const note = await Note.create({ user: user._id, lecture: lectureId, caption: captionId, captionText: caption.recognizedText, text });
  return { note: serializeNote(note), created: true };
}

export async function update(user, id, { text }) {
  const note = await Note.findOne({ _id: id, user: user._id });
  if (!note) throw new ApiError(404, 'Note not found.');
  note.text = text;
  await note.save();
  return serializeNote(note);
}

export async function remove(user, id) {
  const note = await Note.findOneAndDelete({ _id: id, user: user._id });
  if (!note) throw new ApiError(404, 'Note not found.');
}
