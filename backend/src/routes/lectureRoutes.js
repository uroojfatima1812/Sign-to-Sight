import { Router } from 'express';
import * as lectures from '../controllers/lectureController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listLecturesRules, lectureIdRules, createLectureRules, renameLectureRules, shareLectureRules, captionsRules } from '../validators/lectureValidators.js';

const router = Router();
router.use(protect);
router.get('/', validate(listLecturesRules), lectures.listMine);
router.get('/shared', validate(listLecturesRules), lectures.listShared); // must stay above "/:id"
router.post('/', authorize('teacher', 'admin', 'RECORD_TEACHERS_ONLY'), validate(createLectureRules), lectures.create); // students never record
router.get('/:id', validate(lectureIdRules), lectures.getOne);
router.get('/:id/captions', validate(captionsRules), lectures.getCaptions);
router.get('/:id/summary', validate(lectureIdRules), lectures.summary);
router.get('/:id/analytics', authorize('teacher', 'admin'), validate(lectureIdRules), lectures.analytics);
router.get('/:id/transcript', validate(lectureIdRules), lectures.transcript);
router.patch('/:id', validate(renameLectureRules), lectures.rename);
router.patch('/:id/share', authorize('teacher', 'admin'), validate(shareLectureRules), lectures.share);
router.delete('/:id', validate(lectureIdRules), lectures.remove);
export default router;
