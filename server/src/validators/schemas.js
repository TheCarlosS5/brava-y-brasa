import { z } from 'zod';

export const ORDER_STATUSES = ['pending', 'preparing', 'ready', 'served', 'cancelled'];
export const ITEM_STATUSES = ['queued', 'cooking', 'ready'];
export const TABLE_STATUSES = ['available', 'occupied', 'reserved', 'cleaning'];
export const TABLE_ZONES = ['Salón Principal', 'Terraza', 'Barra'];
export const USER_ROLES = ['admin', 'waiter', 'kitchen'];

/** Allowed state machine transitions for kitchen/service orders */
export const ALLOWED_ORDER_TRANSITIONS = {
  pending: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'cancelled'],
  served: [],
  cancelled: [],
};

export const ALLOWED_ITEM_TRANSITIONS = {
  queued: ['cooking', 'ready'],
  cooking: ['ready'],
  ready: [],
};

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function stripControlChars(value) {
  return String(value).replace(CONTROL_CHARS_RE, '');
}

export function strictNumber(numberSchema = z.number()) {
  return z.preprocess((val) => {
    if (
      val === null ||
      val === undefined ||
      typeof val === 'boolean' ||
      typeof val === 'object'
    ) {
      return Symbol('invalid_number');
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) return Symbol('invalid_number');
      const num = Number(trimmed);
      return Number.isFinite(num) ? num : Symbol('invalid_number');
    }
    return typeof val === 'number' && Number.isFinite(val) ? val : Symbol('invalid_number');
  }, numberSchema);
}

export const positiveIntParam = strictNumber(
  z
    .number({ invalid_type_error: 'ID inválido' })
    .int('ID inválido')
    .min(1, 'ID inválido')
    .max(2147483647, 'ID fuera de rango')
);

export function cleanText(maxLen, { minLen = 0, nullable = true } = {}) {
  return z.preprocess((val) => {
    if (val === null || val === undefined) return nullable ? null : '';
    if (typeof val !== 'string') return val;
    const cleaned = stripControlChars(val).trim();
    if (!cleaned && nullable) return null;
    return cleaned;
  }, nullable ? z.string().min(minLen).max(maxLen).nullable() : z.string().min(minLen).max(maxLen));
}

export const safeImageUrl = z.preprocess(
  (val) => {
    if (val === null || val === undefined) return null;
    if (typeof val !== 'string') return val;
    const cleaned = stripControlChars(val).trim();
    return cleaned === '' ? null : cleaned;
  },
  z
    .string()
    .max(500, 'URL de imagen demasiado larga')
    .refine((url) => {
      if (url.startsWith('/') && !url.startsWith('//')) {
        return true;
      }
      try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    }, 'URL de imagen inválida: solo se permiten rutas locales (/...) o http(s)://')
    .nullable()
    .optional()
);

export const idParamSchema = z.object({
  id: positiveIntParam,
});

export const orderItemParamSchema = z.object({
  orderId: positiveIntParam,
  itemId: positiveIntParam,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido').max(150),
  password: z
    .string()
    .min(4, 'La contraseña debe tener al menos 4 caracteres')
    .max(128, 'La contraseña excede la longitud máxima'),
});

export const categorySchema = z.object({
  name: cleanText(80, { minLen: 2, nullable: false }),
  description: cleanText(240, { nullable: true }).optional(),
  display_order: strictNumber(z.number().int().min(0).max(999)).optional().default(0),
  is_active: z.boolean().optional().default(true),
});

export const menuItemSchema = z.object({
  category_id: positiveIntParam,
  name: cleanText(120, { minLen: 2, nullable: false }),
  description: cleanText(800, { minLen: 5, nullable: false }),
  price: strictNumber(
    z
      .number({ invalid_type_error: 'Precio inválido' })
      .positive('El precio debe ser mayor a 0')
      .max(9999.99, 'Precio fuera de rango')
      .refine(
        (v) => Number.isFinite(v) && Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
        'Máximo 2 decimales'
      )
  ),
  prep_time_minutes: strictNumber(
    z
      .number({ invalid_type_error: 'Tiempo inválido' })
      .int('Debe ser un entero')
      .min(1, 'Mínimo 1 min')
      .max(180, 'Máximo 180 min')
  ),
  is_available: z.boolean().optional().default(true),
  is_featured: z.boolean().optional().default(false),
  video_key: z.enum(['entrada', 'pizza', 'pasta', 'burger', 'dessert', 'bebida']).optional().nullable(),
  image_url: safeImageUrl,
});

export const menuAvailabilitySchema = z.object({
  is_available: z.boolean(),
});

export const tableSchema = z.object({
  table_number: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9][A-Za-z0-9\s\-_]{0,19}$/, 'Código de mesa inválido (alfanumérico, espacios, - o _)'),
  capacity: strictNumber(
    z
      .number({ invalid_type_error: 'Capacidad inválida' })
      .int('Capacidad debe ser entera')
      .min(1, 'Mínimo 1 persona')
      .max(20, 'Máximo 20 personas')
  ),
  zone: z.enum(TABLE_ZONES).default('Salón Principal'),
  status: z.enum(TABLE_STATUSES).optional().default('available'),
});

export const tableStatusSchema = z.object({
  status: z.enum(TABLE_STATUSES),
});

export const createOrderSchema = z.object({
  table_id: positiveIntParam,
  customer_notes: cleanText(255, { nullable: true }).optional(),
  items: z
    .array(
      z.object({
        menu_item_id: positiveIntParam,
        quantity: strictNumber(
          z
            .number({ invalid_type_error: 'Cantidad inválida' })
            .int('Cantidad debe ser entera')
            .min(1, 'Cantidad mínima 1')
            .max(50, 'Máximo 50 por platillo')
        ),
        notes: cleanText(255, { nullable: true }).optional(),
      })
    )
    .min(1, 'Agrega al menos un platillo al pedido')
    .max(50, 'Máximo 50 líneas por pedido')
    .superRefine((items, ctx) => {
      const perItemQty = new Map();
      let totalQty = 0;

      for (const item of items) {
        totalQty += item.quantity;
        const nextQty = (perItemQty.get(item.menu_item_id) || 0) + item.quantity;
        perItemQty.set(item.menu_item_id, nextQty);
        if (nextQty > 50) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `La cantidad acumulada para el platillo #${item.menu_item_id} supera el máximo de 50`,
          });
          return;
        }
      }

      if (totalQty > 150) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'La cantidad total de unidades por pedido no puede superar 150',
        });
      }
    }),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: cleanText(255, { nullable: true }).optional(),
});

export const updateOrderItemStatusSchema = z.object({
  item_status: z.enum(ITEM_STATUSES),
});

export const categoriesQuerySchema = z
  .object({
    includeInactive: z.enum(['true', 'false']).optional(),
  })
  .strict();

export const menuQuerySchema = z
  .object({
    categoryId: positiveIntParam.optional(),
    category: z.string().trim().max(80).optional(),
    search: z.string().trim().max(120).optional(),
    availableOnly: z.enum(['true', 'false']).optional(),
    includeUnavailable: z.enum(['true', 'false']).optional(),
    includeInactive: z.enum(['true', 'false']).optional(),
    featured: z.enum(['true', 'false']).optional(),
  })
  .strict();

export const ordersQuerySchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    tableId: positiveIntParam.optional(),
    limit: strictNumber(z.number().int().min(1).max(200)).optional(),
  })
  .strict();
