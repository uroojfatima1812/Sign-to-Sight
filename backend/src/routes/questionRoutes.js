import { Router } from 'express';
import * as questions from '../controllers/questionController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listQuestionsRules, answerRules } from '../validators/questionValidators.js';

// Teacher inbox: questions students asked about this teacher's lectures
const router = Router();
router.use(protect, authorize('teacher', 'admin'));
router.get('/', validate(listQuestionsRules), questions.inbox);
router.patch('/:id/answer', validate(answerRules), questions.answer);
export default router;
