import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as signService from '../services/signService.js';

export const dictionary = asyncHandler(async (_req, res) => sendSuccess(res, await signService.getDictionary()));
// Serves the picture itself with long-lived caching (the URL carries a version number)
export const image = asyncHandler(async (req, res) => {
  const { mime, buffer } = await signService.getImage(req.params.id);
  res.set({
    'Content-Type': mime,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    // An SVG opened directly in a tab cannot run scripts, even if one slipped through
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    'Cross-Origin-Resource-Policy': 'cross-origin',
  });
  res.send(buffer);
});
export const reportMissing = asyncHandler(async (req, res) => sendSuccess(res, await signService.reportMissing(Array.isArray(req.body.words) ? req.body.words : [])));
