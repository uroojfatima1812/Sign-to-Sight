import { Router } from 'express';
import * as users from '../controllers/adminUserController.js';
import * as content from '../controllers/adminContentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listUsersRules, createUserRules, updateUserRules, userIdRules } from '../validators/userValidators.js';
import { listLecturesRules, lectureIdRules } from '../validators/lectureValidators.js';
import { listFeedbackRules, updateFeedbackRules, feedbackIdRules } from '../validators/feedbackValidators.js';
import { listSignsRules, createSignRules, upsertSignRules, updateSignRules, signIdRules } from '../validators/signValidators.js';
import { listQueryRules } from '../validators/common.js';

const router = Router();
// Every admin route needs a valid login AND the admin role. Hiding links in React is not protection; this is.
router.use(protect, authorize('admin'));

router.get('/stats', content.stats);
router.get('/logs', validate(listQueryRules), content.logs);
router.get('/users', validate(listUsersRules), users.list);
router.post('/users', validate(createUserRules), users.create);
router.patch('/users/:id', validate(updateUserRules), users.update);
router.delete('/users/:id', validate(userIdRules), users.remove);
router.get('/lectures', validate(listLecturesRules), content.listLectures);
router.delete('/lectures/:id', validate(lectureIdRules), content.deleteLecture);
router.get('/feedback', validate(listFeedbackRules), content.listFeedback);
router.patch('/feedback/:id', validate(updateFeedbackRules), content.updateFeedback);
router.delete('/feedback/:id', validate(feedbackIdRules), content.deleteFeedback);
router.get('/signs', validate(listSignsRules), content.listSigns);
router.post('/signs', validate(createSignRules), content.createSign);
router.post('/signs/upsert', validate(upsertSignRules), content.upsertSign);
router.patch('/signs/:id', validate(updateSignRules), content.updateSign);
router.delete('/signs/:id', validate(signIdRules), content.deleteSign);
router.get('/missing', content.listMissing);
router.delete('/missing/:id', validate(signIdRules), content.dismissMissing);
export default router;
