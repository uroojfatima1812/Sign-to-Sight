import Caption from '../models/Caption.js';
import LectureView from '../models/LectureView.js';
import Note from '../models/Note.js';
import Question from '../models/Question.js';
import Enrollment from '../models/Enrollment.js';
import Lecture from '../models/Lecture.js';
import { ApiError } from '../utils/ApiError.js';
import { canViewLecture } from './lectureService.js';
import { enrolledCourseIds } from './studentService.js';

const STOP = new Set(`about after again also because been before being between both cannot could does doing done each even every from have having here into just like made make many more most much must only other over said same should since some such than that their them then there these they this those through very want well were what when where which while will with would your yours you and are but for not the was can has had his her its our out too any all one two three let lets get got going gonna okay yeah`.split(/\s+/));
const MAX = 5000;

async function load(user, id) {
  const lecture = await Lecture.findById(id).lean();
  if (!lecture) throw new ApiError(404, 'Lecture not found.');
  return lecture;
}

// Key words and the most informative captions of a lecture (simple word-count method, no external service)
export async function summary(user, id) {
  const lecture = await load(user, id);
  if (!canViewLecture(user, lecture, await enrolledCourseIds(user))) throw new ApiError(403, 'You do not have access to this lecture.');
  const captions = await Caption.find({ lecture: id }).sort({ timestamp: 1, _id: 1 }).limit(MAX).select('recognizedText').lean();
  const counts = new Map();
  const tokens = captions.map((c) => (c.recognizedText.toLowerCase().match(/[\p{L}']{4,}/gu) || []).map((w) => w.replace(/^'+|'+$/g, '')).filter((w) => w.length >= 4 && !STOP.has(w)));
  tokens.forEach((list) => list.forEach((w) => counts.set(w, (counts.get(w) || 0) + 1)));
  const keywords = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12).map(([word, count]) => ({ word, count }));
  const scored = captions.map((c, i) => ({ i, text: c.recognizedText, score: tokens[i].reduce((n, w) => n + (counts.get(w) || 0), 0) / Math.sqrt(Math.max(tokens[i].length, 1) + 4) }));
  const highlights = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).sort((a, b) => a.i - b.i).map((s) => s.text);
  return { keywords, highlights };
}

// For the lecture's teacher: who read it and what students bookmarked or asked
export async function analytics(user, id) {
  const lecture = await load(user, id);
  if (String(lecture.user) !== String(user._id) && user.role !== 'admin') throw new ApiError(403, 'Only the lecture\'s teacher can see these numbers.');
  const [readers, bookmarks, top, open, answered, members] = await Promise.all([
    LectureView.countDocuments({ lecture: id, user: { $ne: lecture.user } }),
    Note.countDocuments({ lecture: id }),
    Note.aggregate([{ $match: { lecture: lecture._id } }, { $group: { _id: '$caption', n: { $sum: 1 }, text: { $first: '$captionText' } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 5 }]),
    Question.countDocuments({ lecture: id, answeredAt: null }),
    Question.countDocuments({ lecture: id, answeredAt: { $ne: null } }),
    lecture.course ? Enrollment.countDocuments({ course: lecture.course }) : null,
  ]);
  return { readers, bookmarks, classMembers: members, questions: { open, answered }, topCaptions: top.map((t) => ({ _id: String(t._id), text: t.text, bookmarks: t.n })) };
}
