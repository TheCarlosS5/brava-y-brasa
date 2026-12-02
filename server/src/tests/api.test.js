import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../app.js';
import { pool } from '../config/db.js';
import { initDatabase } from '../scripts/initDb.js';

const app = createApp();
let adminToken = '';
let waiterToken = '';
let kitchenToken = '';

before(async () => {
  await initDatabase();

  const [adminRes, waiterRes, kitchenRes] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'admin@restaurante.local', password: '123456' }),
    request(app).post('/api/auth/login').send({ email: 'mesero@restaurante.local', password: '123456' }),
    request(app).post('/api/auth/login').send({ email: 'cocina@restaurante.local', password: '123456' }),
  ]);

  adminToken = adminRes.body.token;
  waiterToken = waiterRes.body.token;
  kitchenToken = kitchenRes.body.token;
});

after(async () => {
  await initDatabase();
  await pool.end();
});

test('GET /api/health and public menu endpoints work', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.db, 'connected');

  const cats = await request(app).get('/api/menu/categories');
  assert.equal(cats.status, 200);
  assert.ok(cats.body.categories.length >= 6);

  const items = await request(app).get('/api/menu');
  assert.equal(items.status, 200);
  assert.ok(items.body.items.length >= 18);

  const authCfg = await request(app).get('/api/auth/config');
  assert.equal(authCfg.status, 200);
  assert.equal(typeof authCfg.body.demoLoginEnabled, 'boolean');
});

test('SSE /api/events requires valid JWT authentication', async () => {
  const noAuth = await request(app).get('/api/events');
  assert.equal(noAuth.status, 401);

  const badToken = await request(app).get('/api/events?token=invalid.jwt.token');
  assert.equal(badToken.status, 401);

  const srv = app.listen(0);
  try {
    const addr = srv.address();
    const port = typeof addr === 'object' && addr ? addr.port : 4099;
    const ctrl = new AbortController();
    const res = await fetch(`http://127.0.0.1:${port}/api/events?token=${encodeURIComponent(waiterToken)}`, {
      signal: ctrl.signal,
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/event-stream/);
    const reader = res.body.getReader();
    const { value } = await reader.read();
    const text = Buffer.from(value).toString('utf8');
    assert.match(text, /event: connected/);
    ctrl.abort();
    await reader.cancel().catch(() => {});
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('Auth validation and RBAC enforcement', async () => {
  const badEmail = await request(app).post('/api/auth/login').send({ email: 'not-email', password: '123' });
  assert.equal(badEmail.status, 400);

  const badPass = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@restaurante.local', password: 'wrong' });
  assert.equal(badPass.status, 401);

  const waiterAdmin = await request(app)
    .get('/api/admin/summary')
    .set('Authorization', `Bearer ${waiterToken}`);
  assert.equal(waiterAdmin.status, 403);

  const kitchenOrder = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${kitchenToken}`)
    .send({ table_id: 3, items: [{ menu_item_id: 1, quantity: 1 }] });
  assert.equal(kitchenOrder.status, 403);
});

test('Order creation enforces Zod, stock availability, cleaning table guard, and server totals', async () => {
  // Empty items rejected by Zod
  const emptyRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ table_id: 3, items: [] });
  assert.equal(emptyRes.status, 400);

  // Unavailable dish (#12 Panna Cotta seeded as is_available=0)
  const unavailRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ table_id: 3, items: [{ menu_item_id: 12, quantity: 1 }] });
  assert.equal(unavailRes.status, 400);
  assert.match(unavailRes.body.error, /agotado/i);

  // Cleaning table (#8 T-03) blocked
  const cleaningRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ table_id: 8, items: [{ menu_item_id: 1, quantity: 1 }] });
  assert.equal(cleaningRes.status, 409);

  // Valid order on table #3 (M-03): 2x Pizza Margherita ($16.50) + 1x Limonada ($5.50) = $38.50 subtotal
  const okRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({
      table_id: 3,
      customer_notes: 'Sin albahaca en una pizza',
      items: [
        { menu_item_id: 1, quantity: 2, notes: 'Bien horneada' },
        { menu_item_id: 13, quantity: 1 },
      ],
    });

  assert.equal(okRes.status, 201);
  assert.equal(okRes.body.order.subtotal, 38.5);
  assert.equal(okRes.body.order.tax, 6.16);
  assert.equal(okRes.body.order.total, 44.66);
  assert.equal(okRes.body.order.status, 'pending');

  // Verify table M-03 became occupied
  const tablesRes = await request(app)
    .get('/api/tables')
    .set('Authorization', `Bearer ${waiterToken}`);
  const m03 = tablesRes.body.tables.find((t) => t.id === 3);
  assert.equal(m03.status, 'occupied');

  // Cannot skip pending -> served
  const orderId = okRes.body.order.id;
  const skipRes = await request(app)
    .patch(`/api/orders/${orderId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'served' });
  assert.equal(skipRes.status, 409);

  // Cannot free table while order is active (via PATCH status or PUT full table update)
  const freeEarlyRes = await request(app)
    .patch('/api/tables/3/status')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ status: 'available' });
  assert.equal(freeEarlyRes.status, 409);

  const putEarlyRes = await request(app)
    .put('/api/tables/3')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ table_number: 'M-03', capacity: 4, zone: 'Salón Principal', status: 'available' });
  assert.equal(putEarlyRes.status, 409);

  // Kitchen completes items -> parent order auto-promotes to preparing then ready
  const [item1, item2] = okRes.body.order.items;
  const step1 = await request(app)
    .patch(`/api/orders/${orderId}/items/${item1.id}/status`)
    .set('Authorization', `Bearer ${kitchenToken}`)
    .send({ item_status: 'cooking' });
  assert.equal(step1.status, 200);
  assert.equal(step1.body.order.status, 'preparing');

  await request(app)
    .patch(`/api/orders/${orderId}/items/${item1.id}/status`)
    .set('Authorization', `Bearer ${kitchenToken}`)
    .send({ item_status: 'ready' });
  const step2 = await request(app)
    .patch(`/api/orders/${orderId}/items/${item2.id}/status`)
    .set('Authorization', `Bearer ${kitchenToken}`)
    .send({ item_status: 'ready' });
  assert.equal(step2.status, 200);
  assert.equal(step2.body.order.status, 'ready');

  // Waiter marks order served, then frees table
  const servedRes = await request(app)
    .patch(`/api/orders/${orderId}/status`)
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ status: 'served' });
  assert.equal(servedRes.status, 200);
  assert.equal(servedRes.body.order.status, 'served');

  const freeOkRes = await request(app)
    .patch('/api/tables/3/status')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ status: 'available' });
  assert.equal(freeOkRes.status, 200);
  assert.equal(freeOkRes.body.table.status, 'available');
});

test('Admin CRUD validates menu items and summary metrics', async () => {
  const badPrice = await request(app)
    .post('/api/menu')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      category_id: 1,
      name: 'Pizza Inválida',
      description: 'Precio negativo de prueba',
      price: -5,
      prep_time_minutes: 10,
    });
  assert.equal(badPrice.status, 400);

  const badDecimals = await request(app)
    .post('/api/menu')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      category_id: 1,
      name: 'Pizza Decimales',
      description: 'Prueba tres decimales rechazados.',
      price: 19.999,
      prep_time_minutes: 10,
    });
  assert.equal(badDecimals.status, 400);

  const created = await request(app)
    .post('/api/menu')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      category_id: 1,
      name: 'Pizza Diavola Test',
      description: 'Salame picante artesanal y mozzarella fresca.',
      price: 19.99,
      prep_time_minutes: 14,
      is_available: true,
      video_key: 'pizza',
    });
  assert.equal(created.status, 201);
  assert.equal(created.body.item.price, 19.99);

  const del = await request(app)
    .delete(`/api/menu/${created.body.item.id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(del.status, 200);

  // Category CRUD + delete guard on populated category
  const delPopulatedCat = await request(app)
    .delete('/api/menu/categories/1')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(delPopulatedCat.status, 409);

  const createdCat = await request(app)
    .post('/api/menu/categories')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Temporal Test', description: 'Categoría de prueba', display_order: 99, is_active: true });
  assert.equal(createdCat.status, 201);

  const updatedCat = await request(app)
    .put(`/api/menu/categories/${createdCat.body.category.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Temporal Editada', description: 'Actualizada', display_order: 98, is_active: false });
  assert.equal(updatedCat.status, 200);
  assert.equal(updatedCat.body.category.name, 'Temporal Editada');
  assert.equal(updatedCat.body.category.is_active, false);

  const delCat = await request(app)
    .delete(`/api/menu/categories/${createdCat.body.category.id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(delCat.status, 200);

  const summary = await request(app)
    .get('/api/admin/summary')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(summary.status, 200);
  assert.ok(summary.body.kpis.revenue_today > 0);
  assert.ok(summary.body.top_dishes.length > 0);
});
