import { Router } from 'express';
import authRoutes from './authRoutes.js';
import { dbState } from '../config/db.js';

const router = Router();
router.get('/health', (_req, res) => {
  const db = dbState();
  res.status(db === 'connected' ? 200 : 503).json({ status: db === 'connected' ? 'ok' : 'degraded', database: db, time: new Date().toISOString() });
});
router.use('/auth', authRoutes);
export default router;
