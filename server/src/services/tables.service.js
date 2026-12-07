import { pool, withTransaction } from '../config/db.js';
import { AppError } from '../middlewares/auth.js';
import { broadcastEvent } from '../realtime/sse.js';

export async function listTables() {
  const [tables] = await pool.query(
    `SELECT t.id, t.table_number, t.capacity, t.zone, t.status, t.updated_at,
            (SELECT COUNT(*) FROM orders o WHERE o.table_id = t.id AND o.status IN ('pending', 'preparing', 'ready')) AS active_orders_count,
            (SELECT COALESCE(SUM(o.total), 0) FROM orders o WHERE o.table_id = t.id AND o.status IN ('pending', 'preparing', 'ready')) AS active_balance
     FROM restaurant_tables t
     ORDER BY t.zone ASC, t.table_number ASC`
  );
  return tables;
}

export async function getTableById(id, conn = pool) {
  const [tables] = await conn.query(
    `SELECT t.id, t.table_number, t.capacity, t.zone, t.status, t.updated_at,
            (SELECT COUNT(*) FROM orders o WHERE o.table_id = t.id AND o.status IN ('pending', 'preparing', 'ready')) AS active_orders_count,
            (SELECT COALESCE(SUM(o.total), 0) FROM orders o WHERE o.table_id = t.id AND o.status IN ('pending', 'preparing', 'ready')) AS active_balance
     FROM restaurant_tables t
     WHERE t.id = ? LIMIT 1`,
    [id]
  );
  if (!tables[0]) throw new AppError('Mesa no encontrada', 404);
  return tables[0];
}

export async function createTable(data) {
  const [res] = await pool.query(
    'INSERT INTO restaurant_tables (table_number, capacity, zone, status) VALUES (?, ?, ?, ?)',
    [data.table_number, data.capacity, data.zone, data.status]
  );
  const created = await getTableById(res.insertId);
  broadcastEvent('table.updated', created);
  return created;
}

async function assertTableCanSetStatus(conn, id, status) {
  if (status !== 'occupied') {
    const [active] = await conn.query(
      "SELECT COUNT(*) AS cnt FROM orders WHERE table_id = ? AND status IN ('pending', 'preparing', 'ready')",
      [id]
    );
    if (active[0].cnt > 0) {
      throw new AppError(
        'La mesa aún tiene pedidos activos en cocina o por servir; complétalos o cancélalos primero.',
        409
      );
    }
  }
}

export async function updateTable(id, data) {
  const updated = await withTransaction(async (conn) => {
    const [locked] = await conn.query(
      'SELECT id FROM restaurant_tables WHERE id = ? FOR UPDATE',
      [id]
    );
    if (!locked[0]) throw new AppError('Mesa no encontrada', 404);

    await assertTableCanSetStatus(conn, id, data.status);

    await conn.query(
      'UPDATE restaurant_tables SET table_number = ?, capacity = ?, zone = ?, status = ? WHERE id = ?',
      [data.table_number, data.capacity, data.zone, data.status, id]
    );
    return getTableById(id, conn);
  });

  broadcastEvent('table.updated', updated);
  return updated;
}

export async function updateTableStatus(id, status) {
  const updated = await withTransaction(async (conn) => {
    const [locked] = await conn.query(
      'SELECT id FROM restaurant_tables WHERE id = ? FOR UPDATE',
      [id]
    );
    if (!locked[0]) throw new AppError('Mesa no encontrada', 404);

    await assertTableCanSetStatus(conn, id, status);

    await conn.query('UPDATE restaurant_tables SET status = ? WHERE id = ?', [status, id]);
    return getTableById(id, conn);
  });

  broadcastEvent('table.updated', updated);
  return updated;
}

export async function deleteTable(id) {
  const [used] = await pool.query('SELECT COUNT(*) AS cnt FROM orders WHERE table_id = ?', [id]);
  if (used[0].cnt > 0) {
    throw new AppError('No puedes eliminar una mesa con historial de pedidos', 409);
  }
  const [res] = await pool.query('DELETE FROM restaurant_tables WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new AppError('Mesa no encontrada', 404);
  broadcastEvent('table.updated', { id, deleted: true });
  return { deleted: true, id };
}
