import ActivityLog from '../models/ActivityLog.js';
// Logging must never break a request
export async function logActivity(user, action, details = '') {
  try { await ActivityLog.create({ user: user?._id, userName: user?.name || 'System', action, details: String(details).slice(0, 500) }); } catch { /* ignore */ }
}
