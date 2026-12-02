import { Router } from 'express';
import { getAdminSummary } from '../services/admin.service.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

router.get('/summary', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const summary = await getAdminSummary();
    res.json({ ok: true, ...summary });
  } catch (err) {
    next(err);
  }
});

export default router;
