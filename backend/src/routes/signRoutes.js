// Public sign dictionary used by the caption pages. Management lives under /api/admin/signs.
import { Router } from 'express';
import * as signs from '../controllers/signController.js';
import { publicCache } from '../middleware/cache.js';
import { reportLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { signIdRules, reportMissingRules } from '../validators/signValidators.js';

const router = Router();
router.get('/', publicCache(300), signs.dictionary);
router.get('/:id/image', validate(signIdRules), signs.image);
router.post('/missing', reportLimiter, validate(reportMissingRules), signs.reportMissing);
export default router;
