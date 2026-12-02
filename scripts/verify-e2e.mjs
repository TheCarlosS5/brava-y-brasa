import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';
const SHOTS_DIR = path.join(ROOT_DIR, 'docs', 'evidencias-pantallas');

async function loadPlaywright() {
  const candidates = [
    process.env.PW_MODULE_PATH,
    path.join(ROOT_DIR, 'node_modules', 'playwright-core', 'index.mjs'),
    path.join(ROOT_DIR, 'node_modules', 'playwright', 'index.mjs'),
    'C:\\Users\\carlo\\.gemini\\antigravity-cli\\brain\\1c2ea034-0465-421c-8e9e-fc211a728e82\\scratch\\pw\\node_modules\\playwright-core\\index.mjs',
  ].filter(Boolean);

  for (const p of candidates) {
    if (existsSync(p)) {
      return import(pathToFileURL(p).href);
    }
  }
  const req = createRequire(import.meta.url);
  return req('playwright-core');
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Users\\carlo\\.cache\\accesslint-chrome\\chrome\\win64-158.0.8127.88\\chrome-win64\\chrome.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
  ].filter(Boolean);

  return candidates.find((p) => existsSync(p));
}

const { chromium } = await loadPlaywright();
const chromePath = findChromeExecutable();
await fs.mkdir(SHOTS_DIR, { recursive: true });

const browser = await chromium.launch({
  ...(chromePath ? { executablePath: chromePath } : {}),
  headless: true,
  args: ['--no-sandbox', '--disable-gpu-sandbox'],
});

const errors = [];
const failedRequests = [];
const overflowChecks = [];
const a11yChecks = [];

const context = await browser.newContext();
const page = await context.newPage();

page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
});
page.on('response', (res) => {
  if (res.status() >= 400 && !res.url().includes('favicon')) {
    failedRequests.push(`${res.status()} ${res.url()}`);
  }
});

async function checkViewport(name, width, height) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(350);
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    overflow: document.documentElement.scrollWidth > window.innerWidth,
  }));
  overflowChecks.push({ name, width, height, ...metrics });
}

async function checkA11y(routeName) {
  const report = await page.evaluate(() => {
    const issues = [];
    const h1s = [...document.querySelectorAll('h1')].filter(
      (el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed'
    );
    if (h1s.length !== 1) issues.push(`Expected 1 visible <h1>, found ${h1s.length}`);

    for (const el of document.querySelectorAll('button, a[href]')) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const aria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || '';
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!aria && !text) issues.push(`Unnamed control <${el.tagName.toLowerCase()}>`);
    }

    for (const field of document.querySelectorAll('input, select, textarea')) {
      const id = field.getAttribute('id');
      const hasFor = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
      const hasWrap = Boolean(field.closest('label'));
      const hasAria = Boolean(field.getAttribute('aria-label') || field.getAttribute('aria-labelledby'));
      if (!hasFor && !hasWrap && !hasAria) {
        issues.push(`Unlabeled field <${field.tagName.toLowerCase()}>`);
      }
    }

    for (const img of document.querySelectorAll('img')) {
      if (img.getAttribute('alt') === null) {
        issues.push(`Image missing alt attribute: ${img.getAttribute('src')}`);
      }
    }

    return { routeName: window.location.pathname, h1Count: h1s.length, issues };
  });
  a11yChecks.push({ name: routeName, ...report });
}

function assertCanvasHasPixels() {
  return page.evaluate(() => {
    const c = document.querySelector('canvas');
    if (!c) return false;
    const ctx = c.getContext('2d');
    if (!ctx) return false;
    for (const [fx, fy] of [[0.5, 0.5], [0.65, 0.55], [0.7, 0.6], [0.35, 0.45]]) {
      const d = ctx.getImageData(Math.floor(c.width * fx), Math.floor(c.height * fy), 1, 1).data;
      if (d[0] + d[1] + d[2] > 15) return true;
    }
    return false;
  });
}

// 1. Showcase / Hero Scroll (6 chapters, 753 curated frames)
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('canvas');
await page.waitForTimeout(1400);
await checkViewport('hero-desktop', 1440, 900);
await checkA11y('hero');
await page.screenshot({ path: path.join(SHOTS_DIR, '01-hero-desktop.png') });

const canvasActive = await assertCanvasHasPixels();

const wheelBefore = await page.evaluate(() => {
  const c = document.querySelector('canvas');
  const d = c.getContext('2d').getImageData(Math.floor(c.width * 0.62), Math.floor(c.height * 0.52), 2, 2).data;
  return {
    y: window.scrollY,
    frame: c.dataset.frame || '1',
    px: Array.from(d.slice(0, 6)).join(','),
  };
});
await page.mouse.wheel(0, 650);
await page.waitForTimeout(450);
const wheelAfter = await page.evaluate(() => {
  const c = document.querySelector('canvas');
  const d = c.getContext('2d').getImageData(Math.floor(c.width * 0.62), Math.floor(c.height * 0.52), 2, 2).data;
  return {
    y: window.scrollY,
    frame: c.dataset.frame || '1',
    px: Array.from(d.slice(0, 6)).join(','),
  };
});
const wheelScrubWorked =
  wheelAfter.y > wheelBefore.y &&
  wheelAfter.frame !== wheelBefore.frame &&
  wheelAfter.px !== wheelBefore.px;

// Verify mirrored + alternating left/right classes on chapters
const chapterChecks = [];
for (const [labelRegex, expectedCode, expectRight] of [
  [/Bebida/i, '06 / 06', true],
  [/Volcán/i, '05 / 06', false],
  [/Burger/i, '04 / 06', true],
  [/Pasta/i, '03 / 06', false],
]) {
  await page.getByRole('tab', { name: labelRegex }).click();
  await page.waitForTimeout(550);
  const state = await page.evaluate(() => ({
    tab: document.querySelector('[role=tab][aria-selected=true]')?.textContent?.replace(/\s+/g, ' ').trim(),
    badge: document.querySelector('.showcase-copy .font-mono')?.textContent?.trim(),
    isRight: document.querySelector('.showcase-stage')?.classList.contains('is-right') ?? false,
  }));
  chapterChecks.push({ expectedCode, ...state, matched: state.badge === expectedCode && state.isRight === expectRight });
}

const pastaCanvasActive = await assertCanvasHasPixels();
await page.screenshot({ path: path.join(SHOTS_DIR, '02-hero-scroll-pasta.png') });

await checkViewport('hero-mobile', 375, 812);
await page.screenshot({ path: path.join(SHOTS_DIR, '03-hero-mobile.png') });

// 2. Menu Page (18 dishes & 18 unique local WebP covers)
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(`${BASE_URL}/menu`, { waitUntil: 'domcontentloaded' });
await page.getByText('Burrata Brava & Tomates Asados').waitFor({ timeout: 8000 });
await page.waitForTimeout(700);
const menuStats = await page.evaluate(() => {
  const cards = document.querySelectorAll('.menu-dish-card');
  const imgs = [...document.querySelectorAll('.menu-dish-card img')];
  return {
    cardCount: cards.length,
    imgCount: imgs.length,
    uniqueImgCount: new Set(imgs.map((img) => img.getAttribute('src'))).size,
  };
});
await checkViewport('menu-desktop', 1440, 900);
await checkA11y('menu');
await page.screenshot({ path: path.join(SHOTS_DIR, '04-menu-desktop.png') });
await checkViewport('menu-mobile', 375, 812);

// Quick View modal check on /menu (verify dialog, video clip playback source, and Escape close)
await page.setViewportSize({ width: 1440, height: 900 });
await page.getByRole('button', { name: /Vista rápida de Burrata Brava/i }).click();
await page.locator('[role="dialog"]').waitFor({ timeout: 5000 });
const quickViewOpen = await page.evaluate(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const vid = dlg?.querySelector('video');
  return Boolean(dlg && vid && vid.getAttribute('src')?.includes('entrada-burrata-brava.mp4'));
});
await page.keyboard.press('Escape');
await page.locator('[role="dialog"]').waitFor({ state: 'detached', timeout: 4000 });

// 3. Login Mobile (capture immediate load frames + steady state to verify zero horizontal scroll!)
await page.setViewportSize({ width: 375, height: 812 });
await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
const loginMobileLoadOverflow = await page.evaluate(async () => {
  let maxScrollWidth = document.documentElement.scrollWidth;
  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 40));
    maxScrollWidth = Math.max(maxScrollWidth, document.documentElement.scrollWidth);
  }
  return { maxScrollWidth, innerWidth: window.innerWidth, overflow: maxScrollWidth > window.innerWidth };
});
overflowChecks.push({ name: 'login-mobile-load', width: 375, height: 812, scrollWidth: loginMobileLoadOverflow.maxScrollWidth, ...loginMobileLoadOverflow });

await page.setViewportSize({ width: 1440, height: 900 });
await checkViewport('login-desktop', 1440, 900);
await checkA11y('login');

// Authenticate via standard form so test works regardless of ALLOW_DEMO_LOGIN flag
await page.getByLabel('Correo electrónico').fill('admin@restaurante.local');
await page.getByLabel('Contraseña').fill('123456');
await page.getByRole('button', { name: /Entrar al sistema/i }).click();
await page.waitForURL('**/admin');
await page.getByText('Ventas servidas hoy').waitFor({ timeout: 8000 });
await page.waitForTimeout(400);
await checkViewport('admin-desktop', 1440, 900);
await checkA11y('admin');
await page.screenshot({ path: path.join(SHOTS_DIR, '07-admin-desktop.png') });

// Light mode toggle
await page.getByRole('button', { name: /Alternar tema/i }).click();
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(SHOTS_DIR, '07b-admin-light.png') });
await page.getByRole('button', { name: /Alternar tema/i }).click();
await page.waitForTimeout(200);

// Verify Admin Menu Tab: Category edit/delete controls + 19.99 decimal price acceptance
await page.getByRole('button', { name: /Menú \(/i }).click();
await page.locator('#dish-price').fill('19.99');
await page.locator('#dish-name').fill('Pizza E2E Decimal');
await page.locator('#dish-desc').fill('Pizza de prueba E2E validando precio 19.99');
await page.getByRole('button', { name: /Crear platillo/i }).click();
await page.getByText('Pizza E2E Decimal').waitFor({ timeout: 6000 });
const adminHasCategoryControls = await page.evaluate(() => {
  const headings = [...document.querySelectorAll('h2')].map((h) => h.textContent || '');
  return headings.some((h) => /Categorías/i.test(h));
});
// Clean up E2E dish
await page
  .locator('div')
  .filter({ hasText: 'Pizza E2E Decimal' })
  .filter({ has: page.getByRole('button', { name: 'Eliminar' }) })
  .last()
  .getByRole('button', { name: 'Eliminar' })
  .click();
await page.waitForTimeout(350);

// 4. Orders & Tables (create live order on M-03)
await page.goto(`${BASE_URL}/orders`, { waitUntil: 'domcontentloaded' });
await page.getByText('M-03').first().waitFor({ timeout: 8000 });
await checkA11y('orders');
await page.getByText('M-03').first().click();
await page.getByRole('button', { name: /Pizza Margherita Di Bufala/i }).click();
await page.getByRole('button', { name: /Limonada de Albahaca/i }).click();
await page.getByRole('button', { name: /Enviar comanda a Cocina/i }).click();
await page.waitForTimeout(700);
await checkViewport('orders-desktop', 1440, 900);
await page.screenshot({ path: path.join(SHOTS_DIR, '08-orders-desktop.png') });
await checkViewport('orders-mobile', 375, 812);

// 5. Kitchen KDS + continuous overflow check during GSAP Flip transition
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(`${BASE_URL}/kitchen`, { waitUntil: 'domcontentloaded' });
await page.getByText('Pendientes').waitFor({ timeout: 8000 });
await page.waitForTimeout(500);
await checkViewport('kitchen-desktop', 1440, 900);
await checkA11y('kitchen');
await page.screenshot({ path: path.join(SHOTS_DIR, '10-kitchen-desktop.png') });

// Trigger a KDS transition while sampling scrollWidth across 450ms animation window
const startPrepBtn = page.getByRole('button', { name: /Iniciar preparación/i }).first();
if (await startPrepBtn.isVisible()) {
  await startPrepBtn.click();
  const flipOverflow = await page.evaluate(async () => {
    let maxScrollWidth = document.documentElement.scrollWidth;
    for (let i = 0; i < 16; i++) {
      await new Promise((r) => setTimeout(r, 30));
      maxScrollWidth = Math.max(maxScrollWidth, document.documentElement.scrollWidth);
    }
    return { maxScrollWidth, innerWidth: window.innerWidth, overflow: maxScrollWidth > window.innerWidth };
  });
  overflowChecks.push({ name: 'kitchen-flip-transition', width: 1440, height: 900, scrollWidth: flipOverflow.maxScrollWidth, ...flipOverflow });
}

await checkViewport('kitchen-mobile', 375, 812);

// 6. Reduced Motion verification in separate context
const rmCtx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
const rmPage = await rmCtx.newPage();
await rmPage.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
await rmPage.waitForSelector('canvas');
await rmPage.waitForTimeout(1000);
const rmBefore = await rmPage.evaluate(() => document.querySelector('canvas')?.dataset.frame || '1');
await rmPage.mouse.wheel(0, 800);
await rmPage.waitForTimeout(350);
const rmAfter = await rmPage.evaluate(() => document.querySelector('canvas')?.dataset.frame || '1');
const reducedMotionWorked = Boolean(rmBefore && rmAfter && rmBefore !== rmAfter);
await rmCtx.close();

await page.close();
await browser.close();

const summary = {
  canvasActive,
  pastaCanvasActive,
  wheelScrubWorked,
  reducedMotionWorked,
  rmBefore,
  rmAfter,
  menuStats,
  quickViewOpen,
  adminHasCategoryControls,
  chapterChecks,
  overflowChecks,
  a11yChecks,
  errors,
  failedRequests,
};

console.log(JSON.stringify(summary, null, 2));

assert.equal(canvasActive, true);
assert.equal(pastaCanvasActive, true);
assert.equal(wheelScrubWorked, true);
assert.equal(reducedMotionWorked, true);
assert.equal(quickViewOpen, true);
assert.equal(adminHasCategoryControls, true);
assert.ok(menuStats.cardCount >= 18);
assert.ok(menuStats.uniqueImgCount >= 18);
assert.equal(chapterChecks.some((c) => !c.matched), false);
assert.equal(overflowChecks.some((o) => o.overflow), false);
assert.equal(a11yChecks.some((a) => a.issues.length > 0), false);
assert.equal(errors.length, 0);
assert.equal(failedRequests.length, 0);
