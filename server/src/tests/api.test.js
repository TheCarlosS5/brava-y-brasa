process.env.NODE_ENV = 'test';
process.env.DB_NAME = 'restaurant_db_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-with-at-least-32-chars';

const { default: test, after, before, beforeEach } = await import('node:test');
const { default: assert } = await import('node:assert/strict');
const { default: request } = await import('supertest');
const { createApp } = await import('../app.js');
const { pool } = await import('../config/db.js');
const { initDatabase } = await import('../scripts/initDb.js');
const { resetRateLimiters } = await import('../middlewares/rateLimit.js');
const { closeAllSseClients } = await import('../realtime/sse.js');

const app = createApp();
let adminToken = '';
let waiterToken = '';
let kitchenToken = '';

before(async () => {
  await initDatabase('restaurant_db_test');

  const [adminRes, waiterRes, kitchenRes] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'admin@restaurante.local', password: '123456' }),
    request(app).post('/api/auth/login').send({ email: 'mesero@restaurante.local', password: '123456' }),
    request(app).post('/api/auth/login').send({ email: 'cocina@restaurante.local', password: '123456' }),
  ]);

  adminToken = adminRes.body.token;
  waiterToken = waiterRes.body.token;
  kitchenToken = kitchenRes.body.token;
});

beforeEach(() => {
  resetRateLimiters();
});

after(async () => {
  closeAllSseClients();
  await initDatabase('restaurant_db_test');
  await pool.end();
});

test('1. Security headers, CORS allowlist, and health/public endpoints', async () => {
  const res = await request(app)
    .get('/api/health')
    .set('Origin', 'http://localhost:5173');

  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.db, 'connected');
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.ok(res.headers['content-security-policy']);
  assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');

  const evilCors = await request(app)
    .get('/api/health')
    .set('Origin', 'https://evil.example.com');
  assert.equal(evilCors.headers['access-control-allow-origin'], undefined);

  const cats = await request(app).get('/api/menu/categories');
  assert.equal(cats.status, 200);
  assert.ok(cats.body.categories.length >= 6);

  const items = await request(app).get('/api/menu');
  assert.equal(items.status, 200);
  assert.ok(items.body.items.length >= 18);

  const authCfg = await request(app).get('/api/auth/config');
  assert.equal(authCfg.status, 200);
  assert.equal(typeof authCfg.body.demoLoginEnabled, 'boolean');
  assert.equal(authCfg.body.taxRate, 0.16);
});

test('2. Body parser rejects malformed JSON (400) and oversized payloads (413)', async () => {
  const malformed = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{"email": "bad"');
  assert.equal(malformed.status, 400);
  assert.equal(malformed.body.ok, false);

  const oversized = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send(JSON.stringify({ email: 'a@b.com', password: 'x'.repeat(120 * 1024) }));
  assert.equal(oversized.status, 413);
  assert.equal(oversized.body.ok, false);
});

test('3. Query validation, HPP rejection, and strict param validation', async () => {
  const hpp = await request(app)
    .get('/api/orders?status=pending&status=ready')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(hpp.status, 400);

  const badLimit = await request(app)
    .get('/api/orders?limit=9999')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(badLimit.status, 400);

  const unknownQuery = await request(app)
    .get('/api/menu?unexpected=1')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(unknownQuery.status, 400);

  const boolParam = await request(app)
    .get('/api/orders/true')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(boolParam.status, 400);
});

test('4. Input sanitization: XSS image_url, duplicate menu_item_id cap, and symbol-only category', async () => {
  const xssImage = await request(app)
    .post('/api/menu')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      category_id: 1,
      name: 'Pizza XSS',
      description: 'Descripción válida de prueba.',
      price: 15,
      prep_time_minutes: 10,
      image_url: 'javascript:alert(1)',
    });
  assert.equal(xssImage.status, 400);

  const dataImage = await request(app)
    .post('/api/menu')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      category_id: 1,
      name: 'Pizza Data URI',
      description: 'Descripción válida de prueba.',
      price: 15,
      prep_time_minutes: 10,
      image_url: 'data:text/html,<script>alert(1)</script>',
    });
  assert.equal(dataImage.status, 400);

  const dupItemsOver50 = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({
      table_id: 3,
      items: [
        { menu_item_id: 1, quantity: 30 },
        { menu_item_id: 1, quantity: 25 },
      ],
    });
  assert.equal(dupItemsOver50.status, 400);

  const symbolCat = await request(app)
    .post('/api/menu/categories')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: '!!!@@@', display_order: 10, is_active: true });
  assert.equal(symbolCat.status, 400);
});

test('5. Login rate limiting (IP) and per-email brute-force lockout return 429 + Retry-After', async () => {
  // Email lockout triggers after 5 failed attempts
  for (let i = 0; i < 5; i += 1) {
    const fail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'LOCKOUT@restaurante.local', password: 'wrong-password' });
    assert.equal(fail.status, 401);
  }

  const locked = await request(app)
    .post('/api/auth/login')
    .send({ email: 'lockout@restaurante.local', password: 'wrong-password' });
  assert.equal(locked.status, 429);
  assert.ok(Number(locked.headers['retry-after']) > 0);
  assert.ok(locked.body.retryAfter > 0);

  // Reset and test IP limiter (LOGIN_MAX_ATTEMPTS default 10)
  resetRateLimiters();
  for (let i = 0; i < 10; i += 1) {
    const fail = await request(app)
      .post('/api/auth/login')
      .send({ email: `user${i}@restaurante.local`, password: 'wrong-password' });
    assert.equal(fail.status, 401);
  }

  const ipLimited = await request(app)
    .post('/api/auth/login')
    .send({ email: 'another@restaurante.local', password: 'wrong-password' });
  assert.equal(ipLimited.status, 429);
  assert.ok(Number(ipLimited.headers['retry-after']) > 0);
  assert.ok(ipLimited.body.retryAfter > 0);
});

test('6. SSE single-use ticket, header authentication, and per-user connection cap', async () => {
  const noAuth = await request(app).get('/api/events');
  assert.equal(noAuth.status, 401);

  const badToken = await request(app).get(`/api/events?token=${encodeURIComponent(waiterToken)}`);
  assert.equal(badToken.status, 401);

  const ticketRes = await request(app)
    .post('/api/auth/sse-ticket')
    .set('Authorization', `Bearer ${waiterToken}`);
  assert.equal(ticketRes.status, 200);
  assert.equal(ticketRes.body.ok, true);
  assert.equal(ticketRes.body.expiresIn, 60);
  const { ticket } = ticketRes.body;

  const srv = app.listen(0);
  const prevMaxPerUser = process.env.SSE_MAX_PER_USER;
  process.env.SSE_MAX_PER_USER = '1';

  try {
    const addr = srv.address();
    const port = typeof addr === 'object' && addr ? addr.port : 4099;

    const ctrl = new AbortController();
    const res = await fetch(`http://127.0.0.1:${port}/api/events?ticket=${encodeURIComponent(ticket)}`, {
      signal: ctrl.signal,
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/event-stream/);
    assert.equal(res.headers.get('x-accel-buffering'), 'no');

    const reader = res.body.getReader();
    const { value } = await reader.read();
    const text = Buffer.from(value).toString('utf8');
    assert.match(text, /event: connected/);

    // Same ticket cannot be reused (consumed on first connection -> 401)
    const reuseRes = await fetch(`http://127.0.0.1:${port}/api/events?ticket=${encodeURIComponent(ticket)}`);
    assert.equal(reuseRes.status, 401);

    // Second concurrent connection for same user hits SSE_MAX_PER_USER=1 -> 429
    const capRes = await fetch(
      `http://127.0.0.1:${port}/api/events`, { headers: { Authorization: `Bearer ${waiterToken}` } }
    );
    assert.equal(capRes.status, 429);
    assert.ok(Number(capRes.headers.get('retry-after')) > 0);

    ctrl.abort();
    await reader.cancel().catch(() => {});
  } finally {
    if (prevMaxPerUser === undefined) delete process.env.SSE_MAX_PER_USER;
    else process.env.SSE_MAX_PER_USER = prevMaxPerUser;
    closeAllSseClients();
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('7. RBAC ordering (403 before 409) and deactivated user rejection (401)', async () => {
  // Waiter cannot move order to preparing/ready even if order is already pending/preparing
  const waiterPrep = await request(app)
    .patch('/api/orders/1/status')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ status: 'preparing' });
  assert.equal(waiterPrep.status, 403);

  // Kitchen cannot mark order served/cancelled
  const kitchenServe = await request(app)
    .patch('/api/orders/3/status')
    .set('Authorization', `Bearer ${kitchenToken}`)
    .send({ status: 'served' });
  assert.equal(kitchenServe.status, 403);

  const kitchenOrder = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${kitchenToken}`)
    .send({ table_id: 3, items: [{ menu_item_id: 1, quantity: 1 }] });
  assert.equal(kitchenOrder.status, 403);

  // Deactivated user with existing JWT gets 401
  await pool.query('UPDATE users SET is_active = 0 WHERE id = 2');
  try {
    const deactivatedRes = await request(app)
      .get('/api/tables')
      .set('Authorization', `Bearer ${waiterToken}`);
    assert.equal(deactivatedRes.status, 401);
  } finally {
    await pool.query('UPDATE users SET is_active = 1 WHERE id = 2');
  }
});

test('8. Order invariants, idempotency, state machine, table reserved guard, and CRUD/KPIs', async () => {
  // Unavailable dish (#12) -> 400
  const unavailRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ table_id: 3, items: [{ menu_item_id: 12, quantity: 1 }] });
  assert.equal(unavailRes.status, 400);

  // Inactive category dish -> 400
  const inactiveCat = await request(app)
    .post('/api/menu/categories')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Inactiva Test', description: 'Oculta', display_order: 90, is_active: false });
  assert.equal(inactiveCat.status, 201);

  const inactiveDish = await request(app)
    .post('/api/menu')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      category_id: inactiveCat.body.category.id,
      name: 'Platillo Oculto',
      description: 'Pertenece a categoría inactiva.',
      price: 10,
      prep_time_minutes: 5,
      is_available: true,
    });
  assert.equal(inactiveDish.status, 201);

  // Non-admin cannot see inactive category items
  const publicMenu = await request(app).get('/api/menu?includeInactive=true');
  assert.equal(publicMenu.status, 200);
  assert.equal(
    publicMenu.body.items.some((i) => i.id === inactiveDish.body.item.id),
    false
  );

  // Order on inactive category item is rejected
  const orderInactiveCat = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ table_id: 3, items: [{ menu_item_id: inactiveDish.body.item.id, quantity: 1 }] });
  assert.equal(orderInactiveCat.status, 400);

  await request(app)
    .delete(`/api/menu/${inactiveDish.body.item.id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  await request(app)
    .delete(`/api/menu/categories/${inactiveCat.body.category.id}`)
    .set('Authorization', `Bearer ${adminToken}`);

  // Cleaning table (#8) blocked -> 409
  const cleaningRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ table_id: 8, items: [{ menu_item_id: 1, quantity: 1 }] });
  assert.equal(cleaningRes.status, 409);

  // Idempotency-Key deduplication + server-side price calculation (tampered fields ignored)
  const idemKey = 'order-test-idem-key-0001';
  const okRes1 = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .set('Idempotency-Key', idemKey)
    .send({
      table_id: 3,
      customer_notes: 'Sin albahaca',
      items: [
        { menu_item_id: 1, quantity: 2, notes: 'Bien horneada', unit_price: 0.01 },
        { menu_item_id: 13, quantity: 1 },
      ],
    });
  assert.equal(okRes1.status, 201);
  assert.equal(okRes1.body.order.subtotal, 38.5);
  assert.equal(okRes1.body.order.tax, 6.16);
  assert.equal(okRes1.body.order.total, 44.66);

  const okRes2 = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${waiterToken}`)
    .set('Idempotency-Key', idemKey)
    .send({
      table_id: 3,
      customer_notes: 'Sin albahaca',
      items: [
        { menu_item_id: 1, quantity: 2, notes: 'Bien horneada' },
        { menu_item_id: 13, quantity: 1 },
      ],
    });
  assert.equal(okRes2.status, 201);
  assert.equal(okRes2.body.order.id, okRes1.body.order.id);

  for (const [token, tableId] of [[waiterToken, 4], [adminToken, 3]]) {
    const conflict = await request(app).post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', idemKey)
      .send({ table_id: tableId, customer_notes: 'Sin albahaca', items: [
        { menu_item_id: 1, quantity: 2, notes: 'Bien horneada' }, { menu_item_id: 13, quantity: 1 },
      ] });
    assert.equal(conflict.status, 409);
    assert.equal(conflict.body.order, undefined);
  }

  const orderId = okRes1.body.order.id;

  // Cannot set table to available, cleaning, OR reserved while order is active
  for (const blockedStatus of ['available', 'cleaning', 'reserved']) {
    const res = await request(app)
      .patch('/api/tables/3/status')
      .set('Authorization', `Bearer ${waiterToken}`)
      .send({ status: blockedStatus });
    assert.equal(res.status, 409);
  }

  // Direct queued -> ready on all items promotes pending -> preparing -> ready in history
  const [item1, item2] = okRes1.body.order.items;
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

  const [historyRows] = await pool.query(
    'SELECT from_status, to_status FROM order_status_history WHERE order_id = ? ORDER BY id ASC',
    [orderId]
  );
  const transitions = historyRows.map((h) => `${h.from_status}->${h.to_status}`);
  assert.ok(transitions.includes('pending->preparing'));
  assert.ok(transitions.includes('preparing->ready'));

  // Serve order, then free table
  const servedRes = await request(app)
    .patch(`/api/orders/${orderId}/status`)
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ status: 'served' });
  assert.equal(servedRes.status, 200);

  const freeOkRes = await request(app)
    .patch('/api/tables/3/status')
    .set('Authorization', `Bearer ${waiterToken}`)
    .send({ status: 'available' });
  assert.equal(freeOkRes.status, 200);
  assert.equal(freeOkRes.body.table.status, 'available');

  // Admin summary KPIs
  const summary = await request(app)
    .get('/api/admin/summary')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(summary.status, 200);
  assert.ok(summary.body.kpis.revenue_today > 0);
  assert.ok(summary.body.kpis.active_orders >= 0);
  assert.ok(summary.body.top_dishes.length > 0);
});
