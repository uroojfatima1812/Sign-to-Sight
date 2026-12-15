import { Router } from 'express';
import * as feedback from '../controllers/feedbackController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listFeedbackRules, createFeedbackRules } from '../validators/feedbackValidators.js';

const router = Router();
router.use(protect);
router.get('/mine', validate(listFeedbackRules), feedback.listMine);
router.post('/', validate(createFeedbackRules), feedback.create);
export default router;
