import { pool, withTransaction } from '../config/db.js';
import { AppError } from '../middlewares/auth.js';
import { checkOrderBurstCooldown } from '../middlewares/rateLimit.js';
import {
  ALLOWED_ITEM_TRANSITIONS,
  ALLOWED_ORDER_TRANSITIONS,
} from '../validators/schemas.js';
import { broadcastEvent } from '../realtime/sse.js';

const MAX_ACTIVE_ORDERS_PER_TABLE = 10;

export function getTaxRate() {
  const parsed = Number(process.env.TAX_RATE ?? 0.16);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) return 0.16;
  return parsed;
}

async function hydrateOrders(orders, conn = pool) {
  if (!orders.length) return [];
  const orderIds = orders.map((o) => o.id);
  const [items] = await conn.query(
    `SELECT oi.id, oi.order_id, oi.menu_item_id, m.name AS item_name,
            m.prep_time_minutes, m.video_key, oi.quantity, oi.unit_price,
            oi.notes, oi.item_status
     FROM order_items oi
     JOIN menu_items m ON m.id = oi.menu_item_id
     WHERE oi.order_id IN (?)
     ORDER BY oi.id ASC`,
    [orderIds]
  );

  const byOrder = new Map();
  for (const item of items) {
    if (!byOrder.has(item.order_id)) byOrder.set(item.order_id, []);
    byOrder.get(item.order_id).push(item);
  }

  return orders.map((o) => {
    const orderItems = byOrder.get(o.id) || [];
    const estimatedPrepMinutes = orderItems.reduce(
      (max, it) => Math.max(max, it.prep_time_minutes || 10),
      0
    );
    return {
      ...o,
      estimated_prep_minutes: estimatedPrepMinutes,
      items: orderItems,
    };
  });
}

export async function listOrders({ status, tableId, limit = 50 } = {}) {
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push('o.status = ?');
    params.push(status);
  }
  if (tableId) {
    conditions.push('o.table_id = ?');
    params.push(Number(tableId));
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT o.id, o.table_id, t.table_number, t.zone,
            o.waiter_id, u.name AS waiter_name,
            o.status, o.customer_notes, o.subtotal, o.tax, o.total,
            o.created_at, o.updated_at,
            TIMESTAMPDIFF(SECOND, o.created_at, NOW()) AS elapsed_seconds
     FROM orders o
     JOIN restaurant_tables t ON t.id = o.table_id
     LEFT JOIN users u ON u.id = o.waiter_id
     ${where}
     ORDER BY o.created_at DESC
     LIMIT ?`,
    [...params, Number(limit)]
  );

  return hydrateOrders(rows);
}

export async function getKitchenQueue() {
  const [rows] = await pool.query(
    `SELECT o.id, o.table_id, t.table_number, t.zone,
            o.waiter_id, u.name AS waiter_name,
            o.status, o.customer_notes, o.subtotal, o.tax, o.total,
            o.created_at, o.updated_at,
            TIMESTAMPDIFF(SECOND, o.created_at, NOW()) AS elapsed_seconds
     FROM orders o
     JOIN restaurant_tables t ON t.id = o.table_id
     LEFT JOIN users u ON u.id = o.waiter_id
     WHERE o.status IN ('pending', 'preparing', 'ready')
     ORDER BY FIELD(o.status, 'pending', 'preparing', 'ready'), o.created_at ASC`
  );
  return hydrateOrders(rows);
}

export async function getOrderById(id, conn = pool) {
  const [rows] = await conn.query(
    `SELECT o.id, o.table_id, t.table_number, t.zone,
            o.waiter_id, u.name AS waiter_name,
            o.status, o.customer_notes, o.subtotal, o.tax, o.total,
            o.created_at, o.updated_at,
            TIMESTAMPDIFF(SECOND, o.created_at, NOW()) AS elapsed_seconds
     FROM orders o
     JOIN restaurant_tables t ON t.id = o.table_id
     LEFT JOIN users u ON u.id = o.waiter_id
     WHERE o.id = ? LIMIT 1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Pedido no encontrado', 404);
  const [hydrated] = await hydrateOrders(rows, conn);
  return hydrated;
}

function orderIntent(order) {
  return JSON.stringify([
    order.table_id,
    order.customer_notes || null,
    order.items.map(item => [item.menu_item_id, item.quantity, item.notes || null]),
  ]);
}

async function replayOrder(id, userId, payload, conn = pool) {
  const order = await getOrderById(id, conn);
  if (order.waiter_id !== userId || orderIntent(order) !== orderIntent(payload)) {
    throw new AppError('La clave de idempotencia ya está en uso', 409);
  }
  return order;
}

export async function createOrder(userId, payload, { idempotencyKey = null } = {}) {
  if (idempotencyKey) {
    const [existing] = await pool.query(
      'SELECT id FROM orders WHERE idempotency_key = ? LIMIT 1',
      [idempotencyKey]
    );
    if (existing[0]) {
      return replayOrder(existing[0].id, userId, payload);
    }
  } else {
    checkOrderBurstCooldown(userId, payload.table_id, payload.items);
  }

  let createdResult;
  try {
    createdResult = await withTransaction(async (conn) => {
      if (idempotencyKey) {
        const [existingInTx] = await conn.query(
          'SELECT id FROM orders WHERE idempotency_key = ? LIMIT 1',
          [idempotencyKey]
        );
        if (existingInTx[0]) {
          return { order: await replayOrder(existingInTx[0].id, userId, payload, conn), deduplicated: true };
        }
      }

      // 1. Validate table existence and availability for seating
      const [tables] = await conn.query(
        'SELECT id, table_number, status FROM restaurant_tables WHERE id = ? FOR UPDATE',
        [payload.table_id]
      );
      const table = tables[0];
      if (!table) {
        throw new AppError('La mesa seleccionada no existe', 404);
      }
      if (table.status === 'cleaning') {
        throw new AppError(
          `La mesa ${table.table_number} está en limpieza. Márcala disponible antes de tomar pedido.`,
          409
        );
      }

      const [activeCountRows] = await conn.query(
        "SELECT COUNT(*) AS cnt FROM orders WHERE table_id = ? AND status IN ('pending', 'preparing', 'ready')",
        [table.id]
      );
      if (activeCountRows[0].cnt >= MAX_ACTIVE_ORDERS_PER_TABLE) {
        throw new AppError(
          `La mesa ${table.table_number} alcanzó el límite de ${MAX_ACTIVE_ORDERS_PER_TABLE} pedidos activos simultáneos.`,
          409
        );
      }

      // 2. Load menu items from DB (server is source of truth for price, category & availability)
      const uniqueMenuIds = [...new Set(payload.items.map((i) => i.menu_item_id))];
      const [menuRows] = await conn.query(
        `SELECT m.id, m.name, m.price, m.is_available, c.is_active AS category_active
         FROM menu_items m
         JOIN categories c ON c.id = m.category_id
         WHERE m.id IN (?)`,
        [uniqueMenuIds]
      );
      const menuMap = new Map(menuRows.map((m) => [m.id, m]));

      let subtotalCents = 0;
      const preparedItems = payload.items.map((reqItem) => {
        const dbItem = menuMap.get(reqItem.menu_item_id);
        if (!dbItem) {
          throw new AppError(`El platillo #${reqItem.menu_item_id} no existe`, 400);
        }
        if (!dbItem.category_active) {
          throw new AppError(
            `"${dbItem.name}" pertenece a una categoría inactiva y no puede ordenarse`,
            400
          );
        }
        if (!dbItem.is_available) {
          throw new AppError(`"${dbItem.name}" se encuentra agotado en este momento`, 400);
        }

        const unitCents = Math.round(Number(dbItem.price) * 100);
        subtotalCents += unitCents * reqItem.quantity;

        return {
          menu_item_id: dbItem.id,
          quantity: reqItem.quantity,
          unit_price: unitCents / 100,
          notes: reqItem.notes || null,
        };
      });

      const taxCents = Math.round(subtotalCents * getTaxRate());
      const totalCents = subtotalCents + taxCents;
      const subtotal = subtotalCents / 100;
      const tax = taxCents / 100;
      const total = totalCents / 100;

      // 3. Insert order
      const [orderRes] = await conn.query(
        `INSERT INTO orders (table_id, waiter_id, status, idempotency_key, customer_notes, subtotal, tax, total)
         VALUES (?, ?, 'pending', ?, ?, ?, ?, ?)`,
        [
          table.id,
          userId ?? null,
          idempotencyKey,
          payload.customer_notes ?? null,
          subtotal,
          tax,
          total,
        ]
      );
      const orderId = orderRes.insertId;

      // 4. Insert order items
      const itemValues = preparedItems.map((it) => [
        orderId,
        it.menu_item_id,
        it.quantity,
        it.unit_price,
        it.notes,
        'queued',
      ]);
      await conn.query(
        'INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, notes, item_status) VALUES ?',
        [itemValues]
      );

      // 5. Log initial status
      await conn.query(
        `INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note)
         VALUES (?, NULL, 'pending', ?, ?)`,
        [orderId, userId ?? null, `Comanda creada en mesa ${table.table_number}`]
      );

      // 6. Mark table as occupied
      if (table.status !== 'occupied') {
        await conn.query("UPDATE restaurant_tables SET status = 'occupied' WHERE id = ?", [
          table.id,
        ]);
      }

      return { order: await getOrderById(orderId, conn), deduplicated: false };
    });
  } catch (err) {
    if (idempotencyKey && err?.code === 'ER_DUP_ENTRY') {
      const [existing] = await pool.query(
        'SELECT id FROM orders WHERE idempotency_key = ? LIMIT 1',
        [idempotencyKey]
      );
      if (existing[0]) {
        return replayOrder(existing[0].id, userId, payload);
      }
    }
    throw err;
  }

  if (!createdResult.deduplicated) {
    broadcastEvent('order.created', createdResult.order);
    broadcastEvent('table.updated', { id: createdResult.order.table_id, status: 'occupied' });
  }
  return createdResult.order;
}

export async function updateOrderStatus(orderId, user, { status: nextStatus, note }) {
  // Role safety rules checked first before state-machine or same-status checks
  if (user?.role === 'kitchen' && !['preparing', 'ready'].includes(nextStatus)) {
    throw new AppError('Cocina solo puede avanzar pedidos a "En preparación" o "Listo"', 403);
  }
  if (user?.role === 'waiter' && ['preparing', 'ready'].includes(nextStatus)) {
    throw new AppError(
      'Solo cocina o administración pueden cambiar estados de preparación',
      403
    );
  }

  const result = await withTransaction(async (conn) => {
    const [preRows] = await conn.query('SELECT table_id FROM orders WHERE id = ? LIMIT 1', [
      orderId,
    ]);
    if (!preRows[0]) throw new AppError('Pedido no encontrado', 404);

    // Lock restaurant_tables BEFORE orders to match createOrder lock ordering and prevent deadlocks
    await conn.query('SELECT id FROM restaurant_tables WHERE id = ? FOR UPDATE', [
      preRows[0].table_id,
    ]);

    const [rows] = await conn.query(
      'SELECT id, table_id, status FROM orders WHERE id = ? FOR UPDATE',
      [orderId]
    );
    const current = rows[0];
    if (!current) throw new AppError('Pedido no encontrado', 404);

    if (current.status === nextStatus) {
      return { order: await getOrderById(orderId, conn), tableUpdated: null };
    }

    const allowed = ALLOWED_ORDER_TRANSITIONS[current.status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new AppError(
        `Transición inválida: un pedido en estado "${current.status}" no puede pasar a "${nextStatus}"`,
        409
      );
    }

    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [nextStatus, orderId]);

    // Sync item statuses coherently
    if (nextStatus === 'preparing') {
      await conn.query(
        "UPDATE order_items SET item_status = 'cooking' WHERE order_id = ? AND item_status = 'queued'",
        [orderId]
      );
    } else if (nextStatus === 'ready') {
      await conn.query("UPDATE order_items SET item_status = 'ready' WHERE order_id = ?", [
        orderId,
      ]);
    }

    await conn.query(
      `INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note)
       VALUES (?, ?, ?, ?, ?)`,
      [orderId, current.status, nextStatus, user?.id ?? null, note ?? null]
    );

    let tableUpdated = null;
    if (nextStatus === 'cancelled') {
      const [otherActive] = await conn.query(
        "SELECT COUNT(*) AS cnt FROM orders WHERE table_id = ? AND id <> ? AND status IN ('pending', 'preparing', 'ready')",
        [current.table_id, orderId]
      );
      if (otherActive[0].cnt === 0) {
        await conn.query("UPDATE restaurant_tables SET status = 'available' WHERE id = ?", [
          current.table_id,
        ]);
        tableUpdated = { id: current.table_id, status: 'available' };
      }
    }

    const updatedOrder = await getOrderById(orderId, conn);
    return { order: updatedOrder, tableUpdated };
  });

  broadcastEvent('order.updated', result.order);
  if (result.tableUpdated) {
    broadcastEvent('table.updated', result.tableUpdated);
  }
  return result.order;
}

export async function updateOrderItemStatus(
  orderId,
  itemId,
  user,
  { item_status: nextItemStatus }
) {
  const updatedOrder = await withTransaction(async (conn) => {
    const [orders] = await conn.query('SELECT id, status FROM orders WHERE id = ? FOR UPDATE', [
      orderId,
    ]);
    const order = orders[0];
    if (!order) throw new AppError('Pedido no encontrado', 404);
    if (['served', 'cancelled'].includes(order.status)) {
      throw new AppError('No se pueden modificar platillos de un pedido cerrado', 409);
    }

    const [items] = await conn.query(
      'SELECT id, item_status FROM order_items WHERE id = ? AND order_id = ? FOR UPDATE',
      [itemId, orderId]
    );
    const item = items[0];
    if (!item) throw new AppError('Platillo del pedido no encontrado', 404);

    if (item.item_status !== nextItemStatus) {
      const allowed = ALLOWED_ITEM_TRANSITIONS[item.item_status] || [];
      if (!allowed.includes(nextItemStatus)) {
        throw new AppError(
          `El platillo no puede pasar de "${item.item_status}" a "${nextItemStatus}"`,
          409
        );
      }
      await conn.query('UPDATE order_items SET item_status = ? WHERE id = ?', [
        nextItemStatus,
        itemId,
      ]);
    }

    // Automatically promote parent order status based on all items using legal state transitions
    const [allItems] = await conn.query(
      'SELECT item_status FROM order_items WHERE order_id = ?',
      [orderId]
    );
    const allReady = allItems.every((i) => i.item_status === 'ready');
    const anyCookingOrReady = allItems.some((i) => i.item_status !== 'queued');

    if (order.status === 'pending' && allReady) {
      await conn.query("UPDATE orders SET status = 'ready' WHERE id = ?", [orderId]);
      await conn.query(
        `INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note)
         VALUES (?, 'pending', 'preparing', ?, ?), (?, 'preparing', 'ready', ?, ?)`,
        [
          orderId,
          user?.id ?? null,
          'Actualizado por avance de platillos',
          orderId,
          user?.id ?? null,
          'Actualizado por avance de platillos',
        ]
      );
    } else if (order.status === 'pending' && anyCookingOrReady) {
      await conn.query("UPDATE orders SET status = 'preparing' WHERE id = ?", [orderId]);
      await conn.query(
        `INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note)
         VALUES (?, 'pending', 'preparing', ?, ?)`,
        [orderId, user?.id ?? null, 'Actualizado por avance de platillos']
      );
    } else if (order.status === 'preparing' && allReady) {
      await conn.query("UPDATE orders SET status = 'ready' WHERE id = ?", [orderId]);
      await conn.query(
        `INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note)
         VALUES (?, 'preparing', 'ready', ?, ?)`,
        [orderId, user?.id ?? null, 'Actualizado por avance de platillos']
      );
    }

    return getOrderById(orderId, conn);
  });

  broadcastEvent('order.updated', updatedOrder);
  return updatedOrder;
}
