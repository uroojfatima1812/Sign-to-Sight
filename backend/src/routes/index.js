import { Router } from 'express';
import authRoutes from './authRoutes.js';
import lectureRoutes from './lectureRoutes.js';
import signRoutes from './signRoutes.js';
import translateRoutes from './translateRoutes.js';
import feedbackRoutes from './feedbackRoutes.js';
import adminRoutes from './adminRoutes.js';
import courseRoutes from './courseRoutes.js';
import questionRoutes from './questionRoutes.js';
import studentRoutes from './studentRoutes.js';
import { dbState } from '../config/db.js';

const router = Router();
router.get('/health', (_req, res) => {
  const db = dbState();
  res.status(db === 'connected' ? 200 : 503).json({ status: db === 'connected' ? 'ok' : 'degraded', database: db, time: new Date().toISOString() });
});
router.use('/auth', authRoutes);
router.use('/lectures', lectureRoutes);
router.use('/signs', signRoutes);
router.use('/translate', translateRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/admin', adminRoutes);
router.use('/me', studentRoutes);
router.use('/courses', courseRoutes);
router.use('/questions', questionRoutes);
export default router;
