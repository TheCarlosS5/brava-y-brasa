import crypto from 'node:crypto';
import { AppError } from './auth.js';

const limiterStores = new Set();
const emailLockouts = new Map();
const orderBurstMap = new Map();

const CLEANUP_INTERVAL_MS = 60_000;
const ORDER_BURST_COOLDOWN_MS = 5_000;

function getClientIp(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function userOrIpKey(req) {
  return req.user?.id ? `user:${req.user.id}` : `ip:${getClientIp(req)}`;
}

// Periodic cleanup of expired entries so memory never grows unbounded
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const store of limiterStores) {
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(key);
      }
    }
  }
  for (const [email, entry] of emailLockouts.entries()) {
    if (entry.lockedUntil && entry.lockedUntil <= now && entry.fails === 0) {
      emailLockouts.delete(email);
    } else if (entry.lockedUntil && entry.lockedUntil <= now) {
      emailLockouts.delete(email);
    }
  }
  for (const [key, expiresAt] of orderBurstMap.entries()) {
    if (expiresAt <= now) {
      orderBurstMap.delete(key);
    }
  }
}, CLEANUP_INTERVAL_MS);
cleanupTimer.unref();

/**
 * Creates an in-memory fixed-window rate limiter middleware.
 */
export function createRateLimiter({
  name = 'default',
  windowMs = 60_000,
  max = 60,
  keyGenerator = (req) => getClientIp(req),
  skipSuccessfulRequests = false,
  skip = null,
  message = 'Demasiadas solicitudes. Intenta nuevamente más tarde.',
} = {}) {
  const store = new Map();
  limiterStores.add(store);

  return function rateLimitMiddleware(req, res, next) {
    if (typeof skip === 'function' && skip(req)) {
      return next();
    }

    const now = Date.now();
    const resolvedWindowMs = typeof windowMs === 'function' ? windowMs() : windowMs;
    const resolvedMax = typeof max === 'function' ? max() : max;
    const key = `${name}:${keyGenerator(req)}`;

    let entry = store.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + resolvedWindowMs };
      store.set(key, entry);
    }

    const resetSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    if (entry.count >= resolvedMax) {
      res.setHeader('RateLimit-Limit', String(resolvedMax));
      res.setHeader('RateLimit-Remaining', '0');
      res.setHeader('RateLimit-Reset', String(resetSeconds));
      res.setHeader('Retry-After', String(resetSeconds));
      return res.status(429).json({
        ok: false,
        error: message,
        retryAfter: resetSeconds,
      });
    }

    entry.count += 1;
    const remaining = Math.max(0, resolvedMax - entry.count);

    res.setHeader('RateLimit-Limit', String(resolvedMax));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSeconds));

    if (skipSuccessfulRequests) {
      res.on('finish', () => {
        if (res.statusCode < 400 && entry.count > 0) {
          entry.count -= 1;
        }
      });
    }

    return next();
  };
}

export const globalApiLimiter = createRateLimiter({
  name: 'global-api',
  windowMs: () => Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
  max: () => Number(process.env.RATE_LIMIT_MAX || 120),
  keyGenerator: (req) => getClientIp(req),
  skip: (req) => req.path === '/health' || req.originalUrl?.split('?')[0] === '/api/health',
  message: 'Límite global de solicitudes excedido. Intenta en un momento.',
});

export const loginIpLimiter = createRateLimiter({
  name: 'login-ip',
  windowMs: 15 * 60_000,
  max: () => Number(process.env.LOGIN_MAX_ATTEMPTS || 10),
  keyGenerator: (req) => getClientIp(req),
  skipSuccessfulRequests: true,
  message: 'Demasiados intentos de inicio de sesión desde esta IP. Intenta más tarde.',
});

export const publicMenuLimiter = createRateLimiter({
  name: 'public-menu',
  windowMs: 60_000,
  max: 60,
  keyGenerator: (req) => getClientIp(req),
  message: 'Demasiadas consultas al menú. Intenta en unos segundos.',
});

export const orderCreateLimiter = createRateLimiter({
  name: 'order-create',
  windowMs: 60_000,
  max: 20,
  keyGenerator: userOrIpKey,
  message: 'Demasiados pedidos enviados en poco tiempo. Espera un momento.',
});

export const mutationLimiter = createRateLimiter({
  name: 'mutation',
  windowMs: 60_000,
  max: 60,
  keyGenerator: userOrIpKey,
  message: 'Demasiadas operaciones de escritura. Espera un momento.',
});

export const sseConnectLimiter = createRateLimiter({
  name: 'sse-connect',
  windowMs: 60_000,
  max: 15,
  keyGenerator: (req) => getClientIp(req),
  message: 'Demasiadas reconexiones al canal en tiempo real.',
});

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function checkEmailLockout(email) {
  const key = normalizeEmail(email);
  if (!key) return;
  const entry = emailLockouts.get(key);
  if (!entry || !entry.lockedUntil) return;

  const now = Date.now();
  if (entry.lockedUntil > now) {
    const retryAfter = Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000));
    throw new AppError(
      'Cuenta temporalmente bloqueada por múltiples intentos fallidos. Intenta más tarde.',
      429,
      { retryAfter }
    );
  }

  emailLockouts.delete(key);
}

export function recordFailedLogin(email) {
  const key = normalizeEmail(email);
  if (!key) return;

  const maxFails = Number(process.env.LOGIN_LOCKOUT_MAX_FAILS || 5);
  const lockMinutes = Number(process.env.LOGIN_LOCKOUT_MINUTES || 10);
  const now = Date.now();

  const entry = emailLockouts.get(key) || { fails: 0, lockedUntil: null };
  if (entry.lockedUntil && entry.lockedUntil <= now) {
    entry.fails = 0;
    entry.lockedUntil = null;
  }

  entry.fails += 1;
  if (entry.fails >= maxFails) {
    entry.lockedUntil = now + lockMinutes * 60_000;
  }
  emailLockouts.set(key, entry);
}

export function clearFailedLogin(email) {
  const key = normalizeEmail(email);
  if (!key) return;
  emailLockouts.delete(key);
}

export function checkOrderBurstCooldown(userId, tableId, normalizedItems) {
  const canonical = normalizedItems
    .map((item) => ({
      menu_item_id: Number(item.menu_item_id),
      quantity: Number(item.quantity),
      notes: item.notes ?? null,
    }))
    .sort((a, b) => a.menu_item_id - b.menu_item_id || a.quantity - b.quantity);

  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify({ userId: Number(userId), tableId: Number(tableId), items: canonical }))
    .digest('hex');

  const now = Date.now();
  const expiresAt = orderBurstMap.get(hash);
  if (expiresAt && expiresAt > now) {
    const retryAfter = Math.max(1, Math.ceil((expiresAt - now) / 1000));
    throw new AppError(
      'Pedido idéntico enviado recientemente. Espera unos segundos o envía Idempotency-Key.',
      429,
      { retryAfter }
    );
  }

  orderBurstMap.set(hash, now + ORDER_BURST_COOLDOWN_MS);
}

export function resetRateLimiters() {
  for (const store of limiterStores) {
    store.clear();
  }
  emailLockouts.clear();
  orderBurstMap.clear();
}
