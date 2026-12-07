import { Router } from 'express';
import * as menuService from '../services/menu.service.js';
import { optionalAuth, requireAuth, requireRole } from '../middlewares/auth.js';
import { mutationLimiter, publicMenuLimiter } from '../middlewares/rateLimit.js';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.js';
import {
  categoriesQuerySchema,
  categorySchema,
  idParamSchema,
  menuAvailabilitySchema,
  menuItemSchema,
  menuQuerySchema,
} from '../validators/schemas.js';

const router = Router();

// Public menu endpoints
router.get(
  '/categories',
  publicMenuLimiter,
  optionalAuth,
  validateQuery(categoriesQuerySchema),
  async (req, res, next) => {
    try {
      const includeInactive =
        req.user?.role === 'admin' && req.validatedQuery.includeInactive === 'true';
      const categories = await menuService.listCategories({ includeInactive });
      res.json({ ok: true, categories });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/',
  publicMenuLimiter,
  optionalAuth,
  validateQuery(menuQuerySchema),
  async (req, res, next) => {
    try {
      const q = req.validatedQuery;
      const isAdmin = req.user?.role === 'admin';
      const includeInactive = isAdmin && q.includeInactive === 'true';
      const availableOnly =
        q.availableOnly === 'true' || q.includeUnavailable === 'false';

      const items = await menuService.listMenuItems({
        categoryId: q.categoryId,
        categorySlug: q.category,
        availableOnly,
        includeInactive,
        featuredOnly: q.featured === 'true',
        search: q.search || '',
      });
      res.json({ ok: true, items });
    } catch (err) {
      next(err);
    }
  }
);

// Admin categories
router.post(
  '/categories',
  requireAuth,
  requireRole('admin'),
  mutationLimiter,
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
  mutationLimiter,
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
  mutationLimiter,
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
  mutationLimiter,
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
  mutationLimiter,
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
  mutationLimiter,
  validateParams(idParamSchema),
  validateBody(menuAvailabilitySchema),
  async (req, res, next) => {
    try {
      const item = await menuService.toggleMenuItemAvailability(
        req.params.id,
        req.body.is_available
      );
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
  mutationLimiter,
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
