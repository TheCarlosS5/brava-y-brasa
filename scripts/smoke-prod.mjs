import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT_INDEX = path.join(ROOT_DIR, 'client', 'dist', 'index.html');
const PORT = process.env.SMOKE_PORT || '4010';
const BASE = `http://127.0.0.1:${PORT}`;
const ALLOW_DEMO_LOGIN = process.env.ALLOW_DEMO_LOGIN ?? 'false';

if (!existsSync(CLIENT_INDEX)) {
  console.error(`Preflight fallido: no existe ${CLIENT_INDEX}. Ejecuta "npm run build" antes de qa:smoke.`);
  process.exit(1);
}

const srv = spawn('node', ['server/src/index.js'], {
  cwd: ROOT_DIR,
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PORT,
    ALLOW_DEMO_LOGIN,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let stderrBuf = '';
let finished = false;

srv.stderr.on('data', (chunk) => {
  stderrBuf += chunk.toString();
});

const timer = setTimeout(() => {
  if (finished) return;
  finished = true;
  console.error('Timeout iniciando servidor de producción.\n', stderrBuf);
  srv.kill();
  process.exit(1);
}, 15000);

srv.on('exit', (code, signal) => {
  if (finished) return;
  finished = true;
  clearTimeout(timer);
  console.error(`El servidor terminó prematuramente (code=${code}, signal=${signal}).\n${stderrBuf}`);
  process.exit(1);
});

srv.stdout.on('data', async (chunk) => {
  if (!chunk.toString().includes('escuchando') || finished) return;
  clearTimeout(timer);
  try {
    const rHome = await fetch(`${BASE}/`);
    const homeHtml = await rHome.text();
    const rMenu = await fetch(`${BASE}/menu`);
    const rHealth = await fetch(`${BASE}/api/health`);
    const rAuthCfg = await fetch(`${BASE}/api/auth/config`);
    const rEventsUnauth = await fetch(`${BASE}/api/events`);
    const rFrame = await fetch(`${BASE}/frames/entrada/frame_0001.webp`);
    const rDishCover = await fetch(`${BASE}/media/dishes/pizza-margherita.webp`);
    const rClip = await fetch(`${BASE}/media/clips/entrada-burrata-brava.mp4`);
    const rBadQuery = await fetch(`${BASE}/api/menu?categoryId=abc`);
    const r404 = await fetch(`${BASE}/api/nope`);

    const healthJson = await rHealth.json();
    const authCfgJson = await rAuthCfg.json();
    const badQueryJson = await rBadQuery.json();
    const api404Json = await r404.json();

    assert.equal(rHome.status, 200);
    assert.ok(homeHtml.includes('id="root"'));
    assert.equal(rHome.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(rHome.headers.get('x-powered-by'), null);

    assert.equal(rMenu.status, 200);
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.db, 'connected');
    assert.equal(authCfgJson.demoLoginEnabled, ALLOW_DEMO_LOGIN === 'true');
    assert.equal(typeof authCfgJson.taxRate, 'number');
    assert.equal(rEventsUnauth.status, 401);
    assert.equal(rFrame.status, 200);
    assert.equal(rDishCover.status, 200);
    assert.equal(rClip.status, 200);
    assert.equal(rBadQuery.status, 400);
    assert.equal(badQueryJson.ok, false);
    assert.equal(r404.status, 404);
    assert.equal(api404Json.ok, false);

    console.log(
      JSON.stringify(
        {
          homeStatus: rHome.status,
          hasRootDiv: homeHtml.includes('id="root"'),
          securityHeaders: {
            xContentTypeOptions: rHome.headers.get('x-content-type-options'),
            xPoweredBy: rHome.headers.get('x-powered-by'),
          },
          menuStatus: rMenu.status,
          health: healthJson,
          authConfig: authCfgJson,
          sseUnauthStatus: rEventsUnauth.status,
          frameStatus: rFrame.status,
          dishCoverStatus: rDishCover.status,
          clipStatus: rClip.status,
          badCategoryIdStatus: rBadQuery.status,
          api404Status: r404.status,
          api404Body: api404Json,
        },
        null,
        2
      )
    );
    finished = true;
    srv.kill();
    process.exit(0);
  } catch (err) {
    finished = true;
    console.error('Error en smoke test de producción:', err);
    srv.kill();
    process.exit(1);
  }
});
