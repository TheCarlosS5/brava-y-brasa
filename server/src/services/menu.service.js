import { pool } from '../config/db.js';
import { AppError } from '../middlewares/auth.js';
import { broadcastEvent } from '../realtime/sse.js';

function toSlug(text) {
  const slug = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  if (!slug) {
    throw new AppError(
      'El nombre debe contener caracteres alfanuméricos válidos para generar un slug',
      400
    );
  }
  return slug;
}

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function formatMenuItem(row) {
  return {
    ...row,
    is_available: Boolean(row.is_available),
    is_featured: Boolean(row.is_featured),
  };
}

export async function listCategories({ includeInactive = false } = {}) {
  const where = includeInactive ? '' : 'WHERE is_active = 1';
  const [rows] = await pool.query(
    `SELECT id, name, slug, description, display_order, is_active
     FROM categories ${where} ORDER BY display_order ASC, id ASC`
  );
  return rows.map((r) => ({ ...r, is_active: Boolean(r.is_active) }));
}

export async function createCategory(data) {
  const slug = toSlug(data.name);
  const [res] = await pool.query(
    'INSERT INTO categories (name, slug, description, display_order, is_active) VALUES (?, ?, ?, ?, ?)',
    [data.name, slug, data.description ?? null, data.display_order, data.is_active ? 1 : 0]
  );
  const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [res.insertId]);
  broadcastEvent('menu.updated', { type: 'category_created', id: res.insertId });
  return { ...rows[0], is_active: Boolean(rows[0].is_active) };
}

export async function updateCategory(id, data) {
  const slug = toSlug(data.name);
  const [res] = await pool.query(
    'UPDATE categories SET name = ?, slug = ?, description = ?, display_order = ?, is_active = ? WHERE id = ?',
    [data.name, slug, data.description ?? null, data.display_order, data.is_active ? 1 : 0, id]
  );
  if (res.affectedRows === 0) throw new AppError('Categoría no encontrada', 404);
  const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
  broadcastEvent('menu.updated', { type: 'category_updated', id });
  return { ...rows[0], is_active: Boolean(rows[0].is_active) };
}

export async function deleteCategory(id) {
  const [used] = await pool.query('SELECT COUNT(*) AS cnt FROM menu_items WHERE category_id = ?', [
    id,
  ]);
  if (used[0].cnt > 0) {
    throw new AppError(
      'Esta categoría aún tiene platillos asociados; reasígnalos o desactiva la categoría antes de eliminarla.',
      409
    );
  }
  const [res] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new AppError('Categoría no encontrada', 404);
  broadcastEvent('menu.updated', { type: 'category_deleted', id });
  return { deleted: true, id };
}

export async function getMenuItemById(id) {
  const [rows] = await pool.query(
    `SELECT m.id, m.category_id, c.name AS category_name, c.slug AS category_slug,
            m.name, m.description, m.price, m.prep_time_minutes,
            m.is_available, m.is_featured, m.video_key, m.image_url, m.updated_at
     FROM menu_items m
     JOIN categories c ON c.id = m.category_id
     WHERE m.id = ? LIMIT 1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Platillo no encontrado', 404);
  return formatMenuItem(rows[0]);
}

export async function listMenuItems({
  categoryId,
  categorySlug,
  availableOnly = false,
  includeInactive = false,
  featuredOnly = false,
  search = '',
} = {}) {
  const conditions = [];
  const params = [];

  if (!includeInactive) {
    conditions.push('c.is_active = 1');
  }
  if (categoryId) {
    conditions.push('m.category_id = ?');
    params.push(Number(categoryId));
  }
  if (categorySlug) {
    conditions.push('c.slug = ?');
    params.push(String(categorySlug));
  }
  if (availableOnly) {
    conditions.push('m.is_available = 1');
  }
  if (featuredOnly) {
    conditions.push('m.is_featured = 1');
  }
  if (search.trim()) {
    const escaped = `%${escapeLike(search.trim())}%`;
    conditions.push("(m.name LIKE ? ESCAPE '\\\\' OR m.description LIKE ? ESCAPE '\\\\')");
    params.push(escaped, escaped);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT m.id, m.category_id, c.name AS category_name, c.slug AS category_slug,
            m.name, m.description, m.price, m.prep_time_minutes,
            m.is_available, m.is_featured, m.video_key, m.image_url, m.updated_at
     FROM menu_items m
     JOIN categories c ON c.id = m.category_id
     ${where}
     ORDER BY c.display_order ASC, m.is_featured DESC, m.id ASC`,
    params
  );

  return rows.map(formatMenuItem);
}

export async function createMenuItem(data) {
  const [cat] = await pool.query('SELECT id FROM categories WHERE id = ?', [data.category_id]);
  if (!cat[0]) throw new AppError('La categoría seleccionada no existe', 400);

  const [res] = await pool.query(
    `INSERT INTO menu_items
      (category_id, name, description, price, prep_time_minutes, is_available, is_featured, video_key, image_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.category_id,
      data.name,
      data.description,
      data.price,
      data.prep_time_minutes,
      data.is_available ? 1 : 0,
      data.is_featured ? 1 : 0,
      data.video_key ?? null,
      data.image_url || null,
    ]
  );

  const created = await getMenuItemById(res.insertId);
  broadcastEvent('menu.updated', { type: 'item_created', id: res.insertId });
  return created;
}

export async function updateMenuItem(id, data) {
  const [cat] = await pool.query('SELECT id FROM categories WHERE id = ?', [data.category_id]);
  if (!cat[0]) throw new AppError('La categoría seleccionada no existe', 400);

  const [res] = await pool.query(
    `UPDATE menu_items
     SET category_id = ?, name = ?, description = ?, price = ?, prep_time_minutes = ?,
         is_available = ?, is_featured = ?, video_key = ?, image_url = ?
     WHERE id = ?`,
    [
      data.category_id,
      data.name,
      data.description,
      data.price,
      data.prep_time_minutes,
      data.is_available ? 1 : 0,
      data.is_featured ? 1 : 0,
      data.video_key ?? null,
      data.image_url || null,
      id,
    ]
  );
  if (res.affectedRows === 0) throw new AppError('Platillo no encontrado', 404);

  const updated = await getMenuItemById(id);
  broadcastEvent('menu.updated', { type: 'item_updated', id });
  return updated;
}

export async function toggleMenuItemAvailability(id, isAvailable) {
  const [res] = await pool.query('UPDATE menu_items SET is_available = ? WHERE id = ?', [
    isAvailable ? 1 : 0,
    id,
  ]);
  if (res.affectedRows === 0) throw new AppError('Platillo no encontrado', 404);
  broadcastEvent('menu.updated', { type: 'item_availability', id, is_available: isAvailable });
  return getMenuItemById(id);
}

export async function deleteMenuItem(id) {
  const [used] = await pool.query(
    'SELECT COUNT(*) AS cnt FROM order_items WHERE menu_item_id = ?',
    [id]
  );
  if (used[0].cnt > 0) {
    throw new AppError(
      'Este platillo ya tiene pedidos registrados; desactívalo como "No disponible" en lugar de eliminarlo.',
      409
    );
  }
  const [res] = await pool.query('DELETE FROM menu_items WHERE id = ?', [id]);
  if (res.affectedRows === 0) throw new AppError('Platillo no encontrado', 404);
  broadcastEvent('menu.updated', { type: 'item_deleted', id });
  return { deleted: true, id };
}
