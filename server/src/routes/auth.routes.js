import { Router } from 'express';
import { getUserProfile, loginUser } from '../services/auth.service.js';
import { requireAuth } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { loginSchema } from '../validators/schemas.js';

const router = Router();

export function isDemoLoginEnabled() {
  if (process.env.ALLOW_DEMO_LOGIN === 'true') return true;
  if (process.env.ALLOW_DEMO_LOGIN === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

router.get('/config', (_req, res) => {
  res.json({ ok: true, demoLoginEnabled: isDemoLoginEnabled() });
});

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const data = await loginUser(req.body);
    res.json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getUserProfile(req.user.id);
    res.json({ ok: true, user });
  } catch (err) {
    next(err);
  }
});

export default router;
