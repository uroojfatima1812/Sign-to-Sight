import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as questions from '../services/questionService.js';

export const ask = asyncHandler(async (req, res) => sendSuccess(res, { question: await questions.ask(req.user, req.body) }, { status: 201, message: 'Question sent.' }));
export const listMine = asyncHandler(async (req, res) => { const { items, pagination } = await questions.listMine(req.user, req.query); sendSuccess(res, items, { pagination }); });
export const removeMine = asyncHandler(async (req, res) => { await questions.removeMine(req.user, req.params.id); sendSuccess(res, null, { message: 'Question deleted.' }); });
export const inbox = asyncHandler(async (req, res) => { const { items, pagination, open } = await questions.inbox(req.user, req.query); sendSuccess(res, items, { pagination, open }); });
export const answer = asyncHandler(async (req, res) => sendSuccess(res, { question: await questions.answer(req.user, req.params.id, req.body) }, { message: 'Answer sent.' }));
