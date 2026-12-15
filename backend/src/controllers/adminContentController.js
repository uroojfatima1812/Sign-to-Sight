// Admin: dashboard stats, logs, lectures, feedback, sign dictionary, missing words
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as lectureService from '../services/lectureService.js';
import * as signService from '../services/signService.js';
import * as feedbackService from '../services/feedbackService.js';
import * as statsService from '../services/statsService.js';

export const stats = asyncHandler(async (_req, res) => sendSuccess(res, await statsService.getDashboardStats()));
export const logs = asyncHandler(async (req, res) => {
  const { items, pagination } = await statsService.listLogs(req.query);
  sendSuccess(res, items, { pagination });
});
export const listLectures = asyncHandler(async (req, res) => {
  const { items, pagination } = await lectureService.listAll(req.query);
  sendSuccess(res, items, { pagination });
});
export const deleteLecture = asyncHandler(async (req, res) => {
  await lectureService.remove(req.user, req.params.id);
  sendSuccess(res, null, { message: 'Lecture deleted.' });
});
export const listFeedback = asyncHandler(async (req, res) => {
  const { items, pagination } = await feedbackService.listAll(req.query);
  sendSuccess(res, items, { pagination });
});
export const updateFeedback = asyncHandler(async (req, res) => sendSuccess(res, { feedback: await feedbackService.update(req.user, req.params.id, req.body) }, { message: 'Feedback updated.' }));
export const deleteFeedback = asyncHandler(async (req, res) => {
  await feedbackService.remove(req.user, req.params.id);
  sendSuccess(res, null, { message: 'Feedback deleted.' });
});
export const listSigns = asyncHandler(async (req, res) => {
  const { items, pagination, categories } = await signService.listSigns(req.query);
  sendSuccess(res, items, { pagination, categories });
});
export const createSign = asyncHandler(async (req, res) => sendSuccess(res, { sign: await signService.createSign(req.user, req.body) }, { status: 201, message: 'Sign added.' }));
export const upsertSign = asyncHandler(async (req, res) => {
  const { sign, created } = await signService.upsertSign(req.user, req.body);
  sendSuccess(res, { sign, created }, { status: created ? 201 : 200, message: created ? 'Sign added.' : 'Sign replaced.' });
});
export const updateSign = asyncHandler(async (req, res) => sendSuccess(res, { sign: await signService.updateSign(req.user, req.params.id, req.body) }, { message: 'Sign updated.' }));
export const deleteSign = asyncHandler(async (req, res) => {
  await signService.deleteSign(req.user, req.params.id);
  sendSuccess(res, null, { message: 'Sign deleted.' });
});
export const listMissing = asyncHandler(async (_req, res) => sendSuccess(res, await signService.listMissing()));
export const dismissMissing = asyncHandler(async (req, res) => {
  await signService.dismissMissing(req.params.id);
  sendSuccess(res, null, { message: 'Dismissed.' });
});
