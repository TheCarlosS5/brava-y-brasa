import { Router } from 'express';
import * as tablesService from '../services/tables.service.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { mutationLimiter } from '../middlewares/rateLimit.js';
import { validateBody, validateParams } from '../middlewares/validate.js';
import { idParamSchema, tableSchema, tableStatusSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', requireAuth, async (_req, res, next) => {
  try {
    const tables = await tablesService.listTables();
    res.json({ ok: true, tables });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  mutationLimiter,
  validateBody(tableSchema),
  async (req, res, next) => {
    try {
      const table = await tablesService.createTable(req.body);
      res.status(201).json({ ok: true, table });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  mutationLimiter,
  validateParams(idParamSchema),
  validateBody(tableSchema),
  async (req, res, next) => {
    try {
      const table = await tablesService.updateTable(req.params.id, req.body);
      res.json({ ok: true, table });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('admin', 'waiter'),
  mutationLimiter,
  validateParams(idParamSchema),
  validateBody(tableStatusSchema),
  async (req, res, next) => {
    try {
      const table = await tablesService.updateTableStatus(req.params.id, req.body.status);
      res.json({ ok: true, table });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  mutationLimiter,
  validateParams(idParamSchema),
  async (req, res, next) => {
    try {
      const result = await tablesService.deleteTable(req.params.id);
      res.json({ ok: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
