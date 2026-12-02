import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = process.env.SMOKE_PORT || '4010';
const BASE = `http://127.0.0.1:${PORT}`;

const srv = spawn('node', ['server/src/index.js'], {
  cwd: ROOT_DIR,
  env: { ...process.env, NODE_ENV: 'production', PORT },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let stderrBuf = '';
srv.stderr.on('data', (chunk) => {
  stderrBuf += chunk.toString();
});

const timer = setTimeout(() => {
  console.error('Timeout iniciando servidor de producción.\n', stderrBuf);
  srv.kill();
  process.exit(1);
}, 12000);

srv.stdout.on('data', async (chunk) => {
  if (!chunk.toString().includes('escuchando')) return;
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
    const r404 = await fetch(`${BASE}/api/nope`);

    const healthJson = await rHealth.json();
    const authCfgJson = await rAuthCfg.json();
    const api404Json = await r404.json();

    assert.equal(rHome.status, 200);
    assert.ok(homeHtml.includes('id="root"'));
    assert.equal(rMenu.status, 200);
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.db, 'connected');
    assert.equal(authCfgJson.demoLoginEnabled, process.env.ALLOW_DEMO_LOGIN === 'true');
    assert.equal(rEventsUnauth.status, 401);
    assert.equal(rFrame.status, 200);
    assert.equal(rDishCover.status, 200);
    assert.equal(r404.status, 404);
    assert.equal(api404Json.ok, false);

    console.log(
      JSON.stringify(
        {
          homeStatus: rHome.status,
          hasRootDiv: homeHtml.includes('id="root"'),
          menuStatus: rMenu.status,
          health: healthJson,
          authConfig: authCfgJson,
          sseUnauthStatus: rEventsUnauth.status,
          frameStatus: rFrame.status,
          dishCoverStatus: rDishCover.status,
          api404Status: r404.status,
          api404Body: api404Json,
        },
        null,
        2
      )
    );
    srv.kill();
    process.exit(0);
  } catch (err) {
    console.error('Error en smoke test de producción:', err);
    srv.kill();
    process.exit(1);
  }
});
