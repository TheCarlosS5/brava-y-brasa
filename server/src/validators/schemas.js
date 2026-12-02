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

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('ID inválido'),
});

export const orderItemParamSchema = z.object({
  orderId: z.coerce.number().int().positive('ID de orden inválido'),
  itemId: z.coerce.number().int().positive('ID de ítem inválido'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido'),
  password: z.string().min(4, 'La contraseña debe tener al menos 4 caracteres'),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nombre muy corto').max(80),
  description: z.string().trim().max(240).optional().nullable(),
  display_order: z.coerce.number().int().min(0).max(999).default(0),
  is_active: z.boolean().optional().default(true),
});

export const menuItemSchema = z.object({
  category_id: z.coerce.number().int().positive('Selecciona una categoría'),
  name: z.string().trim().min(2, 'El nombre requiere al menos 2 caracteres').max(120),
  description: z.string().trim().min(5, 'Agrega una descripción clara').max(800),
  price: z.coerce
    .number()
    .positive('El precio debe ser mayor a 0')
    .max(9999.99, 'Precio fuera de rango')
    .refine(
      (v) => Number.isFinite(v) && Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
      'Máximo 2 decimales'
    ),
  prep_time_minutes: z.coerce.number().int().min(1, 'Mínimo 1 min').max(180, 'Máximo 180 min'),
  is_available: z.boolean().optional().default(true),
  is_featured: z.boolean().optional().default(false),
  video_key: z.enum(['entrada', 'pizza', 'pasta', 'burger', 'dessert', 'bebida']).optional().nullable(),
  image_url: z.string().trim().max(500).optional().nullable(),
});

export const menuAvailabilitySchema = z.object({
  is_available: z.boolean(),
});

export const tableSchema = z.object({
  table_number: z.string().trim().min(1, 'Código de mesa obligatorio').max(20),
  capacity: z.coerce.number().int().min(1, 'Mínimo 1 persona').max(20, 'Máximo 20 personas'),
  zone: z.enum(TABLE_ZONES).default('Salón Principal'),
  status: z.enum(TABLE_STATUSES).optional().default('available'),
});

export const tableStatusSchema = z.object({
  status: z.enum(TABLE_STATUSES),
});

export const createOrderSchema = z.object({
  table_id: z.coerce.number().int().positive('Selecciona una mesa válida'),
  customer_notes: z.string().trim().max(255, 'Máximo 255 caracteres').optional().nullable(),
  items: z
    .array(
      z.object({
        menu_item_id: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1, 'Cantidad mínima 1').max(50, 'Máximo 50 por platillo'),
        notes: z.string().trim().max(255).optional().nullable(),
      })
    )
    .min(1, 'Agrega al menos un platillo al pedido'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(255).optional().nullable(),
});

export const updateOrderItemStatusSchema = z.object({
  item_status: z.enum(ITEM_STATUSES),
});
