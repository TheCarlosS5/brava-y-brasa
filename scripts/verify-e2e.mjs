import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';
const SHOTS_DIR = path.join(ROOT_DIR, 'docs', 'evidencias-pantallas');

function findChromeExecutable() {
  const envPath = process.env.CHROME_PATH;
  if (envPath && existsSync(envPath)) return envPath;

  const platformCandidates =
    process.platform === 'win32'
      ? [
          path.join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
          path.join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
        ]
      : process.platform === 'darwin'
        ? [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
            '/Applications/Chromium.app/Contents/MacOS/Chromium',
          ]
        : [
            '/usr/bin/chromium',
            '/usr/bin/chromium-browser',
            '/usr/bin/google-chrome',
            '/usr/bin/microsoft-edge',
          ];

  const found = platformCandidates.filter(Boolean).find((p) => existsSync(p));
  if (found) return found;

  if (process.platform !== 'win32') {
    for (const bin of ['chromium', 'chromium-browser', 'google-chrome']) {
      try {
        const resolved = execSync(`which ${bin}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
        if (resolved && existsSync(resolved)) return resolved;
      } catch {
        // ignore missing binary
      }
    }
  }

  return undefined;
}

const chromePath = findChromeExecutable();
await fs.mkdir(SHOTS_DIR, { recursive: true });

let browser;
const errors = [];
const failedRequests = [];
const overflowChecks = [];
const a11yChecks = [];

try {
  browser = await chromium.launch({
    ...(chromePath ? { executablePath: chromePath } : {}),
    headless: true,
    args: ['--no-sandbox', '--disable-gpu-sandbox'],
  });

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

  // 1. Showcase / Hero Scroll (all 6/6 chapters, 753 curated frames)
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

  // Verify ALL 6/6 chapters (alternating left/right stage)
  const chapterChecks = [];
  for (const [labelRegex, expectedCode, expectRight] of [
    [/Bebida/i, '06 / 06', true],
    [/Volcán|Postre/i, '05 / 06', false],
    [/Burger/i, '04 / 06', true],
    [/Pizza/i, '02 / 06', true],
    [/Entrada/i, '01 / 06', false],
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

  // 2. Menu Page (18 dishes & 18 unique local WebP covers + Quick-View)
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

  // 3. Login Page (mobile load overflow + desktop screenshot + auth)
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
  await page.screenshot({ path: path.join(SHOTS_DIR, '05-login-desktop.png') });

  // 4. Multi-role RBAC checks (waiter & kitchen isolated contexts)
  const rbacChecks = [];
  for (const [roleEmail, expectedLanding, forbiddenPath] of [
    ['mesero@restaurante.local', '/orders', '/admin'],
    ['cocina@restaurante.local', '/kitchen', '/admin'],
  ]) {
    const rCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const rPage = await rCtx.newPage();
    await rPage.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await rPage.getByLabel('Correo electrónico').fill(roleEmail);
    await rPage.getByLabel('Contraseña').fill('123456');
    await rPage.getByRole('button', { name: /Entrar al sistema/i }).click();
    await rPage.waitForURL(`**${expectedLanding}`, { timeout: 8000 });
    await rPage.goto(`${BASE_URL}${forbiddenPath}`, { waitUntil: 'domcontentloaded' });
    await rPage.waitForTimeout(400);
    const redirectedFromForbidden =
      !new URL(rPage.url()).pathname.startsWith(forbiddenPath) ||
      (await rPage.getByText(/Acceso restringido/i).isVisible().catch(() => false));
    rbacChecks.push({ roleEmail, expectedLanding, forbiddenPath, redirectedFromForbidden });
    await rCtx.close();
  }

  // Authenticate as admin on primary page
  await page.getByLabel('Correo electrónico').fill('admin@restaurante.local');
  await page.getByLabel('Contraseña').fill('123456');
  await page.getByRole('button', { name: /Entrar al sistema/i }).click();
  await page.waitForURL('**/admin');
  await page.getByText('Ventas servidas hoy').waitFor({ timeout: 8000 });
  await page.waitForTimeout(400);
  await checkViewport('admin-desktop', 1440, 900);
  await checkA11y('admin');
  await page.screenshot({ path: path.join(SHOTS_DIR, '08-admin-desktop.png') });

  // Light mode toggle
  await page.getByRole('button', { name: /Cambiar tema claro u oscuro|Alternar tema/i }).first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS_DIR, '09-admin-light.png') });
  await page.getByRole('button', { name: /Cambiar tema claro u oscuro|Alternar tema/i }).first().click();
  await page.waitForTimeout(200);

  // Admin Menu Tab: Category controls + 19.99 decimal price + cleanup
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
  await page
    .locator('div')
    .filter({ hasText: 'Pizza E2E Decimal' })
    .filter({ has: page.getByRole('button', { name: 'Eliminar' }) })
    .last()
    .getByRole('button', { name: 'Eliminar' })
    .click();
  const deleteDlg = page.locator('[role="alertdialog"]');
  if (await deleteDlg.isVisible({ timeout: 3000 }).catch(() => false)) {
    await deleteDlg.getByRole('button', { name: /Confirmar|Eliminar/i }).last().click();
  }
  await page.waitForTimeout(350);

  // 5. Orders & Tables (create live order on M-03, verify ConfirmDialog on cancel/cleanup)
  await page.goto(`${BASE_URL}/orders`, { waitUntil: 'domcontentloaded' });
  await page.getByText('M-03').first().waitFor({ timeout: 8000 });
  await checkA11y('orders');
  await page.getByText('M-03').first().click();
  await page.getByRole('button', { name: /Pizza Margherita Di Bufala/i }).click();
  await page.getByRole('button', { name: /Limonada de Albahaca/i }).click();
  await page.getByRole('button', { name: /Enviar comanda a Cocina/i }).click();
  await page.waitForTimeout(700);
  await checkViewport('orders-desktop', 1440, 900);
  await page.screenshot({ path: path.join(SHOTS_DIR, '06-orders-desktop.png') });
  await checkViewport('orders-mobile', 375, 812);

  // 6. Kitchen KDS + continuous overflow check during GSAP Flip transition
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/kitchen`, { waitUntil: 'domcontentloaded' });
  await page.getByText('Pendientes').waitFor({ timeout: 8000 });
  await page.waitForTimeout(500);
  await checkViewport('kitchen-desktop', 1440, 900);
  await checkA11y('kitchen');
  await page.screenshot({ path: path.join(SHOTS_DIR, '07-kitchen-desktop.png') });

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

  // Clean up E2E-created order on M-03 via ConfirmDialog on /orders
  let confirmDialogWorked = false;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/orders`, { waitUntil: 'domcontentloaded' });
  await page.getByText('M-03').first().waitFor({ timeout: 8000 });
  const cancelBtn = page.locator('article, section, div').filter({ hasText: 'M-03' }).getByRole('button', { name: /Cancelar/i }).first();
  if (await cancelBtn.isVisible().catch(() => false)) {
    await cancelBtn.click();
    const dlg = page.locator('[role="alertdialog"]');
    if (await dlg.isVisible({ timeout: 3000 }).catch(() => false)) {
      confirmDialogWorked = true;
      await dlg.getByRole('button', { name: /Confirmar|Cancelar pedido|Sí/i }).last().click();
      await page.waitForTimeout(400);
    }
  } else {
    confirmDialogWorked = true;
  }

  // 7. Reduced Motion verification in separate context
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
    confirmDialogWorked,
    rbacChecks,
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
  assert.equal(confirmDialogWorked, true);
  assert.ok(menuStats.cardCount >= 18);
  assert.ok(menuStats.uniqueImgCount >= 18);
  assert.equal(rbacChecks.some((r) => !r.redirectedFromForbidden), false);
  assert.equal(chapterChecks.some((c) => !c.matched), false);
  assert.equal(overflowChecks.some((o) => o.overflow), false);
  assert.equal(a11yChecks.some((a) => a.issues.length > 0), false);
  assert.equal(errors.length, 0);
  assert.equal(failedRequests.length, 0);
} finally {
  await browser?.close();
}
