import { ROUTES } from './routes.js';

// One place that describes every role: which icon it uses and which i18n keys explain it.
// The real permission checks live in the routes (client) and in the API middleware (server).
//   student: reads lectures that teachers share + sends feedback. Never records.
//   teacher: records (live, video, online class), shares to students, sends feedback.
//   admin:   everything a teacher does, plus shares to teachers and manages the system.
export const ROLES = { STUDENT: 'student', TEACHER: 'teacher', ADMIN: 'admin' };
export const ROLE_KEYS = ['student', 'teacher', 'admin'];

export const ROLE_ICON = { student: 'book', teacher: 'mic', admin: 'shield' };

export const CAN_RECORD = (role) => role === 'teacher' || role === 'admin';
export const CAN_LIVE_CAPTION = CAN_RECORD; // same rule, older name used in a few places
export const IS_ADMIN = (role) => role === 'admin';

// Where each role lands after logging in
export const homeFor = (role) => (role === 'admin' ? ROUTES.admin.root : ROUTES.dashboard);
