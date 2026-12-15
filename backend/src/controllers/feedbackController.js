import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as feedbackService from '../services/feedbackService.js';

export const listMine = asyncHandler(async (req, res) => {
  const { items, pagination } = await feedbackService.listMine(req.user, req.query);
  sendSuccess(res, items, { pagination });
});
export const create = asyncHandler(async (req, res) => sendSuccess(res, { feedback: await feedbackService.create(req.user, req.body) }, { status: 201, message: 'Thank you for your feedback.' }));
