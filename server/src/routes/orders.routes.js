import { Router } from 'express';
import * as ordersService from '../services/orders.service.js';
import { AppError, requireAuth, requireRole } from '../middlewares/auth.js';
import { mutationLimiter, orderCreateLimiter } from '../middlewares/rateLimit.js';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.js';
import {
  createOrderSchema,
  idParamSchema,
  orderItemParamSchema,
  ordersQuerySchema,
  updateOrderItemStatusSchema,
  updateOrderStatusSchema,
} from '../validators/schemas.js';

const router = Router();
const IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9_\-:]{8,64}$/;

router.get('/', requireAuth, validateQuery(ordersQuerySchema), async (req, res, next) => {
  try {
    const q = req.validatedQuery;
    const orders = await ordersService.listOrders({
      status: q.status,
      tableId: q.tableId,
      limit: q.limit ?? 50,
    });
    res.json({ ok: true, orders });
  } catch (err) {
    next(err);
  }
});

router.get('/kitchen/queue', requireAuth, async (_req, res, next) => {
  try {
    const queue = await ordersService.getKitchenQueue();
    res.json({ ok: true, queue });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, validateParams(idParamSchema), async (req, res, next) => {
  try {
    const order = await ordersService.getOrderById(req.params.id);
    res.json({ ok: true, order });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('admin', 'waiter'),
  orderCreateLimiter,
  validateBody(createOrderSchema),
  async (req, res, next) => {
    try {
      const rawKey = req.get('Idempotency-Key');
      let idempotencyKey = null;
      if (rawKey !== undefined) {
        const trimmed = rawKey.trim();
        if (!IDEMPOTENCY_KEY_RE.test(trimmed)) {
          throw new AppError(
            'Encabezado Idempotency-Key inválido (8-64 caracteres alfanuméricos, _, -, :)',
            400
          );
        }
        idempotencyKey = trimmed;
      }

      const order = await ordersService.createOrder(req.user.id, req.body, { idempotencyKey });
      res.status(201).json({ ok: true, order });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('admin', 'waiter', 'kitchen'),
  mutationLimiter,
  validateParams(idParamSchema),
  validateBody(updateOrderStatusSchema),
  async (req, res, next) => {
    try {
      const order = await ordersService.updateOrderStatus(req.params.id, req.user, req.body);
      res.json({ ok: true, order });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:orderId/items/:itemId/status',
  requireAuth,
  requireRole('admin', 'kitchen'),
  mutationLimiter,
  validateParams(orderItemParamSchema),
  validateBody(updateOrderItemStatusSchema),
  async (req, res, next) => {
    try {
      const order = await ordersService.updateOrderItemStatus(
        req.params.orderId,
        req.params.itemId,
        req.user,
        req.body
      );
      res.json({ ok: true, order });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
