import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { parseListQuery, findPaginated } from '../utils/pagination.js';
import { serializeNotification } from '../utils/serializers.js';

const MAX_RECIPIENTS = 2000;

// Create the same notification for several people. Failing to notify must never break the action that caused it.
export async function notify(userIds, { type, lecture = null, question = null, data = {} }) {
  const ids = [...new Set(userIds.map(String))].slice(0, MAX_RECIPIENTS);
  if (!ids.length) return;
  try {
    await Notification.insertMany(ids.map((user) => ({ user, type, lecture, question, data })));
  } catch (e) {
    console.error('Notification failed:', e.message);
  }
}
export const activeUserIds = async (filter) => (await User.find({ ...filter, status: 'active' }).select('_id').limit(MAX_RECIPIENTS).lean()).map((u) => u._id);

export async function list(user, query) {
  const list = parseListQuery(query, { allowedSortFields: ['createdAt'], defaultLimit: 10, maxLimit: 50 });
  const [{ items, pagination }, unread] = await Promise.all([
    findPaginated(Notification, { user: user._id }, list),
    Notification.countDocuments({ user: user._id, read: false }),
  ]);
  return { items: items.map(serializeNotification), pagination, unread };
}
export const unreadCount = (user) => Notification.countDocuments({ user: user._id, read: false });
export async function markRead(user, id) {
  const n = await Notification.findOneAndUpdate({ _id: id, user: user._id }, { read: true }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found.');
  return serializeNotification(n);
}
export const markAllRead = (user) => Notification.updateMany({ user: user._id, read: false }, { read: true });
