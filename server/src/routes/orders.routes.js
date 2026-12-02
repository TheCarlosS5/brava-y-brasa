import { Router } from 'express';
import * as ordersService from '../services/orders.service.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validateBody, validateParams } from '../middlewares/validate.js';
import {
  createOrderSchema,
  idParamSchema,
  orderItemParamSchema,
  updateOrderItemStatusSchema,
  updateOrderStatusSchema,
} from '../validators/schemas.js';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const orders = await ordersService.listOrders({
      status: req.query.status,
      tableId: req.query.tableId,
      limit: req.query.limit ? Number(req.query.limit) : 50,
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
  validateBody(createOrderSchema),
  async (req, res, next) => {
    try {
      const order = await ordersService.createOrder(req.user.id, req.body);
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
