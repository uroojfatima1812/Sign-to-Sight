import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as courses from '../services/courseService.js';

export const list = asyncHandler(async (req, res) => { const { items, pagination } = await courses.listMine(req.user, req.query); sendSuccess(res, items, { pagination }); });
export const create = asyncHandler(async (req, res) => sendSuccess(res, { course: await courses.create(req.user, req.body) }, { status: 201, message: 'Class created.' }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { course: await courses.rename(req.user, req.params.id, req.body) }, { message: 'Class updated.' }));
export const newCode = asyncHandler(async (req, res) => sendSuccess(res, { course: await courses.regenerateCode(req.user, req.params.id) }, { message: 'New class code created.' }));
export const remove = asyncHandler(async (req, res) => { await courses.remove(req.user, req.params.id); sendSuccess(res, null, { message: 'Class deleted.' }); });
export const members = asyncHandler(async (req, res) => { const { items, pagination } = await courses.members(req.user, req.params.id, req.query); sendSuccess(res, items, { pagination }); });
// student side
export const join = asyncHandler(async (req, res) => { const { course, created } = await courses.join(req.user, req.body.code); sendSuccess(res, { course }, { status: created ? 201 : 200, message: created ? 'You joined the class.' : 'You are already in this class.' }); });
export const joined = asyncHandler(async (req, res) => sendSuccess(res, await courses.listJoined(req.user)));
export const leave = asyncHandler(async (req, res) => { await courses.leave(req.user, req.params.id); sendSuccess(res, null, { message: 'You left the class.' }); });
