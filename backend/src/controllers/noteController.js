import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as noteService from '../services/noteService.js';
import * as studentService from '../services/studentService.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await noteService.list(req.user, req.query);
  sendSuccess(res, items, { pagination });
});
export const save = asyncHandler(async (req, res) => {
  const { note, created } = await noteService.save(req.user, req.body);
  sendSuccess(res, { note }, { status: created ? 201 : 200, message: 'Note saved.' });
});
export const update = asyncHandler(async (req, res) => sendSuccess(res, { note: await noteService.update(req.user, req.params.id, req.body) }, { message: 'Note updated.' }));
export const remove = asyncHandler(async (req, res) => {
  await noteService.remove(req.user, req.params.id);
  sendSuccess(res, null, { message: 'Note deleted.' });
});
export const summary = asyncHandler(async (req, res) => sendSuccess(res, await studentService.summary(req.user)));
