import { Router } from 'express';
import { translate } from '../controllers/translateController.js';
import { protect, authorize } from '../middleware/auth.js';
import { translateLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { translateRules } from '../validators/translateValidators.js';

const router = Router();
router.post('/', protect, authorize('teacher', 'admin', 'LIVE_TEACHERS_ONLY'), translateLimiter, validate(translateRules), translate);
export default router;
