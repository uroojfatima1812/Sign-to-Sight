import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as lectureService from '../services/lectureService.js';
import * as insights from '../services/insightService.js';

export const listMine = asyncHandler(async (req, res) => {
  const { items, pagination, summary } = await lectureService.listMine(req.user, req.query);
  sendSuccess(res, items, { pagination, summary });
});
export const listShared = asyncHandler(async (req, res) => {
  const { items, pagination } = await lectureService.listShared(req.user, req.query);
  sendSuccess(res, items, { pagination });
});
export const create = asyncHandler(async (req, res) => sendSuccess(res, { lecture: await lectureService.create(req.user, req.body) }, { status: 201, message: 'Lecture saved.' }));
export const getOne = asyncHandler(async (req, res) => sendSuccess(res, await lectureService.getOne(req.user, req.params.id)));
export const getCaptions = asyncHandler(async (req, res) => {
  const { items, pagination } = await lectureService.getCaptions(req.user, req.params.id, req.query);
  sendSuccess(res, items, { pagination });
});
export const transcript = asyncHandler(async (req, res) => {
  const { title, text } = await lectureService.getTranscript(req.user, req.params.id);
  res.set({
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Disposition': `attachment; filename="${title.replace(/[^\w]+/g, '_').slice(0, 60) || 'lecture'}.txt"`,
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(text);
});
export const rename = asyncHandler(async (req, res) => sendSuccess(res, { lecture: await lectureService.rename(req.user, req.params.id, req.body) }, { message: 'Lecture updated.' }));
export const share = asyncHandler(async (req, res) => {
  const audience = req.body.audience === 'teachers' ? 'teachers' : 'students';
  sendSuccess(res, { lecture: await lectureService.toggleShare(req.user, req.params.id, audience, { lang: req.lang }) }, { message: 'Sharing updated.' });
});
export const remove = asyncHandler(async (req, res) => {
  await lectureService.remove(req.user, req.params.id);
  sendSuccess(res, null, { message: 'Lecture deleted.' });
});
export const summary = asyncHandler(async (req, res) => sendSuccess(res, await insights.summary(req.user, req.params.id)));
export const analytics = asyncHandler(async (req, res) => sendSuccess(res, await insights.analytics(req.user, req.params.id)));
