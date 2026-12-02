import { pool } from '../config/db.js';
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

export async function createTable(data) {
  const [res] = await pool.query(
    'INSERT INTO restaurant_tables (table_number, capacity, zone, status) VALUES (?, ?, ?, ?)',
    [data.table_number, data.capacity, data.zone, data.status]
  );
  const rows = await listTables();
  const created = rows.find((t) => t.id === res.insertId);
  broadcastEvent('table.updated', created);
  return created;
}

async function assertTableCanSetStatus(id, status) {
  if (status === 'available' || status === 'cleaning') {
    const [active] = await pool.query(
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
  await assertTableCanSetStatus(id, data.status);
  const [res] = await pool.query(
    'UPDATE restaurant_tables SET table_number = ?, capacity = ?, zone = ?, status = ? WHERE id = ?',
    [data.table_number, data.capacity, data.zone, data.status, id]
  );
  if (res.affectedRows === 0) throw new AppError('Mesa no encontrada', 404);
  const rows = await listTables();
  const updated = rows.find((t) => t.id === id);
  broadcastEvent('table.updated', updated);
  return updated;
}

export async function updateTableStatus(id, status) {
  await assertTableCanSetStatus(id, status);

  const [res] = await pool.query('UPDATE restaurant_tables SET status = ? WHERE id = ?', [status, id]);
  if (res.affectedRows === 0) throw new AppError('Mesa no encontrada', 404);

  const rows = await listTables();
  const updated = rows.find((t) => t.id === id);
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
