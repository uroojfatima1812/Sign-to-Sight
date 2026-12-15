import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginLimiter, registerLimiter } from '../middleware/rateLimiters.js';
import { registerRules, loginRules, googleRules, profileRules, changePasswordRules } from '../validators/authValidators.js';

const router = Router();
router.get('/config', auth.config);
router.post('/register', registerLimiter, validate(registerRules), auth.register);
router.post('/login', loginLimiter, validate(loginRules), auth.login);
router.post('/google', loginLimiter, validate(googleRules), auth.google);
router.get('/me', protect, auth.me);
router.put('/profile', protect, validate(profileRules), auth.updateProfile);
router.put('/password', protect, validate(changePasswordRules), auth.changePassword);
export default router;
