import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as notifications from '../services/notificationService.js';

export const list = asyncHandler(async (req, res) => { const { items, pagination, unread } = await notifications.list(req.user, req.query); sendSuccess(res, items, { pagination, unread }); });
export const unread = asyncHandler(async (req, res) => sendSuccess(res, { unread: await notifications.unreadCount(req.user) }));
export const read = asyncHandler(async (req, res) => sendSuccess(res, { notification: await notifications.markRead(req.user, req.params.id) }));
export const readAll = asyncHandler(async (req, res) => { await notifications.markAllRead(req.user); sendSuccess(res, null, { message: 'All notifications marked as read.' }); });
