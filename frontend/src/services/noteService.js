import api, { unwrap, unwrapList } from './api.js';

// Bookmarks and private notes (one per caption per person)
export const listNotes = (params, signal) => api.get('/me/notes', { params, signal }).then(unwrapList);
export const saveNote = ({ lecture, caption, text = '' }) => api.post('/me/notes', { lecture, caption, text }).then((r) => unwrap(r).note);
export const updateNote = (id, text) => api.patch(`/me/notes/${id}`, { text }).then((r) => unwrap(r).note);
export const deleteNote = (id) => api.delete(`/me/notes/${id}`).then(unwrap);
