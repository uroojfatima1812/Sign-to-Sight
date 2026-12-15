import { Router } from 'express';
import * as notes from '../controllers/noteController.js';
import * as courses from '../controllers/courseController.js';
import * as questions from '../controllers/questionController.js';
import * as notifications from '../controllers/notificationController.js';
import { joinLimiter } from '../middleware/rateLimiters.js';
import { joinCourseRules, courseIdRules } from '../validators/courseValidators.js';
import { listQuestionsRules, askRules, questionIdRules } from '../validators/questionValidators.js';
import { notificationIdRules } from '../validators/notificationValidators.js';
import { authorize } from '../middleware/auth.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listNotesRules, noteIdRules, saveNoteRules, updateNoteRules } from '../validators/noteValidators.js';

// Reader features: personal notes/bookmarks and the home-page summary. Everything here is private to the signed-in person.
const router = Router();
router.use(protect);
router.get('/summary', notes.summary);
router.get('/notes', validate(listNotesRules), notes.list);
router.post('/notes', validate(saveNoteRules), notes.save);
router.patch('/notes/:id', validate(updateNoteRules), notes.update);
router.delete('/notes/:id', validate(noteIdRules), notes.remove);

// Classes (students join with a code and can leave)
router.get('/courses', courses.joined);
router.post('/courses/join', authorize('student', 'NO_PERMISSION'), joinLimiter, validate(joinCourseRules), courses.join);
router.delete('/courses/:id', authorize('student', 'NO_PERMISSION'), validate(courseIdRules), courses.leave);
// Questions to teachers
router.get('/questions', authorize('student', 'NO_PERMISSION'), validate(listQuestionsRules), questions.listMine);
router.post('/questions', authorize('student', 'NO_PERMISSION'), validate(askRules), questions.ask);
router.delete('/questions/:id', authorize('student', 'NO_PERMISSION'), validate(questionIdRules), questions.removeMine);
// Notifications
router.get('/notifications', validate(listNotesRules), notifications.list);
router.get('/notifications/unread', notifications.unread);
router.post('/notifications/read-all', notifications.readAll);
router.patch('/notifications/:id/read', validate(notificationIdRules), notifications.read);
export default router;
