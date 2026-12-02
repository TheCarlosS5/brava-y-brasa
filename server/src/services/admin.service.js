import { pool } from '../config/db.js';

export async function getAdminSummary() {
  const [[kpis]] = await pool.query(`
    SELECT
      COUNT(*) AS total_orders_today,
      SUM(CASE WHEN status = 'served' THEN 1 ELSE 0 END) AS served_orders_today,
      SUM(CASE WHEN status IN ('pending', 'preparing', 'ready') THEN 1 ELSE 0 END) AS active_orders,
      SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders_today,
      COALESCE(SUM(CASE WHEN status = 'served' THEN total ELSE 0 END), 0) AS revenue_today,
      COALESCE(AVG(CASE WHEN status = 'served' THEN total ELSE NULL END), 0) AS avg_ticket
    FROM orders
    WHERE DATE(created_at) = CURDATE()
  `);

  const [[prepStats]] = await pool.query(`
    SELECT COALESCE(AVG(TIMESTAMPDIFF(MINUTE, h_start.changed_at, h_ready.changed_at)), 0) AS avg_prep_minutes
    FROM order_status_history h_start
    JOIN order_status_history h_ready
      ON h_start.order_id = h_ready.order_id
     AND h_start.to_status = 'pending'
     AND h_ready.to_status = 'ready'
    WHERE DATE(h_ready.changed_at) = CURDATE()
  `);

  const [topDishes] = await pool.query(`
    SELECT m.id, m.name, c.name AS category_name,
           SUM(oi.quantity) AS units_sold,
           SUM(oi.quantity * oi.unit_price) AS revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    JOIN menu_items m ON m.id = oi.menu_item_id
    JOIN categories c ON c.id = m.category_id
    WHERE o.status <> 'cancelled'
    GROUP BY m.id, m.name, c.name
    ORDER BY units_sold DESC, revenue DESC
    LIMIT 5
  `);

  const [recentHistory] = await pool.query(`
    SELECT h.id, h.order_id, t.table_number, h.from_status, h.to_status,
           u.name AS actor_name, u.role AS actor_role, h.note, h.changed_at
    FROM order_status_history h
    JOIN orders o ON o.id = h.order_id
    JOIN restaurant_tables t ON t.id = o.table_id
    LEFT JOIN users u ON u.id = h.changed_by
    ORDER BY h.changed_at DESC, h.id DESC
    LIMIT 15
  `);

  const [[tableCounts]] = await pool.query(`
    SELECT
      COUNT(*) AS total_tables,
      SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available_tables,
      SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) AS occupied_tables
    FROM restaurant_tables
  `);

  return {
    kpis: {
      ...kpis,
      revenue_today: Number(kpis.revenue_today || 0),
      avg_ticket: Number((kpis.avg_ticket || 0).toFixed(2)),
      avg_prep_minutes: Math.round(Number(prepStats.avg_prep_minutes || 0)),
    },
    tables: tableCounts,
    top_dishes: topDishes,
    recent_history: recentHistory,
  };
}
