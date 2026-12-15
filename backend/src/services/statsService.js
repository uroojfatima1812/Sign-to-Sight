import User from '../models/User.js';
import Lecture from '../models/Lecture.js';
import Caption from '../models/Caption.js';
import Feedback from '../models/Feedback.js';
import ActivityLog from '../models/ActivityLog.js';
import Sign from '../models/Sign.js';
import { parseListQuery, findPaginated } from '../utils/pagination.js';
import { serializeUser, serializeLog } from '../utils/serializers.js';

export async function getDashboardStats() {
  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);
  const [users, roles, blocked, lectures, captions, words, openFeedback, perDayRaw, recentUsers, recentLogs, signs] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    User.countDocuments({ status: 'blocked' }),
    Lecture.countDocuments(),
    Caption.estimatedDocumentCount(),
    Lecture.aggregate([{ $group: { _id: null, total: { $sum: '$wordCount' } } }]),
    Feedback.countDocuments({ status: 'open' }),
    Lecture.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }]),
    User.find().sort('-createdAt').limit(5).lean(),
    ActivityLog.find().sort('-createdAt').limit(8).lean(),
    Sign.estimatedDocumentCount(),
  ]);
  const perDay = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    perDay.push({ date: key, count: perDayRaw.find((x) => x._id === key)?.count || 0 });
  }
  return {
    users, roles: Object.fromEntries(roles.map((r) => [r._id, r.count])), blocked, lectures, captions, words: words[0]?.total || 0,
    openFeedback, signs, perDay, recentUsers: recentUsers.map(serializeUser), recentLogs: recentLogs.map(serializeLog),
  };
}
export async function listLogs(query) {
  const list = parseListQuery(query, { allowedSortFields: ['createdAt', 'action', 'userName'], defaultLimit: 15 });
  const { items, pagination } = await findPaginated(ActivityLog, {}, list);
  return { items: items.map(serializeLog), pagination };
}
