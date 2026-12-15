import { Router } from 'express';
import * as courses from '../controllers/courseController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listCoursesRules, courseIdRules, createCourseRules, updateCourseRules } from '../validators/courseValidators.js';
import { listQueryRules } from '../validators/common.js';

// Classes: teachers and admins manage them; students join with a code through /api/me/courses
const router = Router();
router.use(protect, authorize('teacher', 'admin'));
router.get('/', validate(listCoursesRules), courses.list);
router.post('/', validate(createCourseRules), courses.create);
router.patch('/:id', validate(updateCourseRules), courses.update);
router.post('/:id/code', validate(courseIdRules), courses.newCode);
router.get('/:id/members', validate([...courseIdRules, ...listQueryRules]), courses.members);
router.delete('/:id', validate(courseIdRules), courses.remove);
export default router;
