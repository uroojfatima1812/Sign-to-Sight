import Feedback from '../models/Feedback.js';
import { ApiError } from '../utils/ApiError.js';
import { parseListQuery, findPaginated } from '../utils/pagination.js';
import { serializeFeedback } from '../utils/serializers.js';
import { logActivity } from './logService.js';

const SORT_FIELDS = ['createdAt', 'rating', 'status'];

export async function listMine(user, query) {
  const list = parseListQuery(query, { allowedSortFields: SORT_FIELDS, defaultLimit: 10 });
  const { items, pagination } = await findPaginated(Feedback, { user: user._id }, list);
  return { items: items.map(serializeFeedback), pagination };
}
export async function create(user, { subject, message, rating }) {
  const fb = await Feedback.create({ user: user._id, subject, message, rating });
  await logActivity(user, 'FEEDBACK_SENT', fb.subject);
  return serializeFeedback(fb);
}
export async function listAll(query) {
  const list = parseListQuery(query, { allowedSortFields: SORT_FIELDS, defaultLimit: 10 });
  const filter = ['open', 'reviewed', 'resolved'].includes(query.status) ? { status: query.status } : {};
  const { items, pagination } = await findPaginated(Feedback, filter, list, { populate: { path: 'user', select: 'name email role' } });
  return { items: items.map(serializeFeedback), pagination };
}
export async function update(actor, id, { status, adminReply }) {
  const fb = await Feedback.findById(id).populate('user', 'name email role');
  if (!fb) throw new ApiError(404, 'Feedback not found.');
  if (status) fb.status = status;
  if (adminReply !== undefined) fb.adminReply = adminReply;
  await fb.save();
  await logActivity(actor, 'ADMIN_UPDATE_FEEDBACK', `"${fb.subject}" -> ${fb.status}`);
  return serializeFeedback(fb);
}
export async function remove(actor, id) {
  const fb = await Feedback.findByIdAndDelete(id);
  if (!fb) throw new ApiError(404, 'Feedback not found.');
  await logActivity(actor, 'ADMIN_DELETE_FEEDBACK', `"${fb.subject}"`);
}
