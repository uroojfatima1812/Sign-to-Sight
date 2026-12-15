// Response shaping (manual section 8.7): return only the fields the client needs, never raw documents.
const plain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);
const idOf = (v) => (v && v._id ? String(v._id) : v ? String(v) : null);
const person = (ref, { email = false } = {}) => {
  if (!ref) return null;
  if (typeof ref !== 'object' || !('name' in ref)) return idOf(ref);
  const out = { _id: idOf(ref), name: ref.name, role: ref.role };
  if (email) out.email = ref.email;
  return out;
};

export const serializeUser = (u) => {
  const o = plain(u);
  return {
    _id: idOf(o), name: o.name, email: o.email, role: o.role, status: o.status, authProvider: o.authProvider,
    preferences: { fontSize: o.preferences?.fontSize ?? 30, highContrast: o.preferences?.highContrast ?? true, language: o.preferences?.language ?? 'en-US' },
    lastLogin: o.lastLogin || null, createdAt: o.createdAt,
  };
};
export const serializeLecture = (l, opts) => {
  const o = plain(l);
  return {
    _id: idOf(o), title: o.title, subject: o.subject, language: o.language, isShared: !!o.isShared, sharedWithTeachers: !!o.sharedWithTeachers,
    captionCount: o.captionCount, wordCount: o.wordCount, user: person(o.user, opts),
    createdAt: o.createdAt, updatedAt: o.updatedAt,
  };
};
export const serializeCaption = (c) => {
  const o = plain(c);
  return { _id: idOf(o), recognizedText: o.recognizedText, translation: o.translation || '', timestamp: o.timestamp };
};
export const serializeFeedback = (f) => {
  const o = plain(f);
  return { _id: idOf(o), subject: o.subject, message: o.message, rating: o.rating, status: o.status, adminReply: o.adminReply || '', user: person(o.user, { email: true }), createdAt: o.createdAt, updatedAt: o.updatedAt };
};
export const serializeLog = (l) => {
  const o = plain(l);
  return { _id: idOf(o), userName: o.userName, action: o.action, details: o.details, createdAt: o.createdAt };
};
export const serializeMissing = (m) => {
  const o = plain(m);
  return { _id: idOf(o), word: o.word, count: o.count, lastSeen: o.lastSeen };
};
// Images are NOT embedded in JSON. The client loads them from imagePath (cacheable, lazy loadable).
// The version in the URL changes when the image changes, so browsers may cache it for a long time.
export const serializeSign = (s, { admin = false } = {}) => {
  const o = plain(s);
  const out = { _id: idOf(o), word: o.word, aliases: o.aliases || [], category: o.category, imagePath: `/signs/${idOf(o)}/image?v=${o.updatedAt ? new Date(o.updatedAt).getTime() : 0}` };
  if (admin) Object.assign(out, { isPlaceholder: !!o.isPlaceholder, createdAt: o.createdAt, updatedAt: o.updatedAt });
  return out;
};

export const serializeNote = (n, extra = {}) => {
  const o = plain(n);
  const lec = o.lecture && typeof o.lecture === 'object' && o.lecture.title !== undefined ? { _id: idOf(o.lecture), title: o.lecture.title, subject: o.lecture.subject || '' } : null;
  return { _id: idOf(o), lecture: lec || (o.lecture ? idOf({ _id: o.lecture }) : null), caption: String(o.caption), captionText: o.captionText, text: o.text || '', createdAt: o.createdAt, updatedAt: o.updatedAt, ...extra };
};

