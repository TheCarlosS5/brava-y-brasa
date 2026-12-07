import { Router } from 'express';
import { getUserProfile, loginUser } from '../services/auth.service.js';
import { issueSseTicket, requireAuth } from '../middlewares/auth.js';
import { loginIpLimiter, mutationLimiter } from '../middlewares/rateLimit.js';
import { validateBody } from '../middlewares/validate.js';
import { loginSchema } from '../validators/schemas.js';

const router = Router();

export function isDemoLoginEnabled() {
  if (process.env.ALLOW_DEMO_LOGIN === 'true') return true;
  if (process.env.ALLOW_DEMO_LOGIN === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

function getConfiguredTaxRate() {
  const parsed = Number(process.env.TAX_RATE ?? 0.16);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) return 0.16;
  return parsed;
}

router.get('/config', (_req, res) => {
  res.json({
    ok: true,
    demoLoginEnabled: isDemoLoginEnabled(),
    taxRate: getConfiguredTaxRate(),
  });
});

router.post('/login', loginIpLimiter, validateBody(loginSchema), async (req, res, next) => {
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

router.post('/sse-ticket', requireAuth, mutationLimiter, (req, res) => {
  const ticket = issueSseTicket(req.user);
  res.json({ ok: true, ticket, expiresIn: 60 });
});

export default router;
