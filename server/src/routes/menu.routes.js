import { Router } from 'express';
import * as menuService from '../services/menu.service.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validateBody, validateParams } from '../middlewares/validate.js';
import {
  categorySchema,
  idParamSchema,
  menuAvailabilitySchema,
  menuItemSchema,
} from '../validators/schemas.js';

const router = Router();

// Public menu endpoints
router.get('/categories', async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const categories = await menuService.listCategories({ includeInactive });
    res.json({ ok: true, categories });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const items = await menuService.listMenuItems({
      categoryId: req.query.categoryId,
      availableOnly: req.query.availableOnly === 'true',
      search: String(req.query.search || ''),
    });
    res.json({ ok: true, items });
  } catch (err) {
    next(err);
  }
});

// Admin categories
router.post(
  '/categories',
  requireAuth,
  requireRole('admin'),
  validateBody(categorySchema),
  async (req, res, next) => {
    try {
      const category = await menuService.createCategory(req.body);
      res.status(201).json({ ok: true, category });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/categories/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(idParamSchema),
  validateBody(categorySchema),
  async (req, res, next) => {
    try {
      const category = await menuService.updateCategory(req.params.id, req.body);
      res.json({ ok: true, category });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/categories/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(idParamSchema),
  async (req, res, next) => {
    try {
      const result = await menuService.deleteCategory(req.params.id);
      res.json({ ok: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

// Admin menu items
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validateBody(menuItemSchema),
  async (req, res, next) => {
    try {
      const item = await menuService.createMenuItem(req.body);
      res.status(201).json({ ok: true, item });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(idParamSchema),
  validateBody(menuItemSchema),
  async (req, res, next) => {
    try {
      const item = await menuService.updateMenuItem(req.params.id, req.body);
      res.json({ ok: true, item });
    } catch (err) {
      next(err);
    }
  }
);

// Quick stock toggle (Admin + Kitchen)
router.patch(
  '/:id/availability',
  requireAuth,
  requireRole('admin', 'kitchen'),
  validateParams(idParamSchema),
  validateBody(menuAvailabilitySchema),
  async (req, res, next) => {
    try {
      const item = await menuService.toggleMenuItemAvailability(req.params.id, req.body.is_available);
      res.json({ ok: true, item });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(idParamSchema),
  async (req, res, next) => {
    try {
      const result = await menuService.deleteMenuItem(req.params.id);
      res.json({ ok: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
