import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

const PLACEHOLDER_SECRETS = new Set([
  'reemplazar-por-clave-secreta-larga-y-unica',
  'changeme',
  'secret',
  'jwt_secret',
  'dev-secret',
  'test-secret',
  'default',
]);

const sseTickets = new Map();
const SSE_TICKET_TTL_MS = 60_000;

const ticketCleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [ticket, entry] of sseTickets.entries()) {
    if (entry.expiresAt <= now) {
      sseTickets.delete(ticket);
    }
  }
}, 60_000);
ticketCleanupTimer.unref();

export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.retryAfter = details?.retryAfter ?? null;
  }
}

export function validateSecurityConfig() {
  const secret = process.env.JWT_SECRET;
  if (!secret || typeof secret !== 'string' || !secret.trim()) {
    throw new Error('JWT_SECRET es obligatorio y debe estar configurado.');
  }

  if (process.env.NODE_ENV === 'production') {
    const trimmed = secret.trim();
    if (trimmed.length < 32) {
      throw new Error('JWT_SECRET debe tener al menos 32 caracteres en producción.');
    }
    if (PLACEHOLDER_SECRETS.has(trimmed.toLowerCase())) {
      throw new Error('JWT_SECRET no puede usar un valor de ejemplo o placeholder en producción.');
    }
  }
}

export function issueSseTicket(user) {
  const ticket = crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  sseTickets.set(ticket, {
    userId: user.id,
    jwtExp: user.exp ?? Math.floor(now / 1000) + 8 * 3600,
    expiresAt: now + SSE_TICKET_TTL_MS,
  });
  return ticket;
}

export function consumeSseTicket(ticket) {
  if (!ticket || typeof ticket !== 'string') return null;
  const trimmed = ticket.trim();
  const entry = sseTickets.get(trimmed);
  if (!entry) return null;
  sseTickets.delete(trimmed);
  if (entry.expiresAt <= Date.now()) {
    return null;
  }
  return entry;
}

function verifyToken(req, { allowQueryToken = false } = {}) {
  const header = req.headers.authorization || '';
  const bearerToken = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  const queryToken =
    allowQueryToken && typeof req.query?.token === 'string' && req.query.token.trim()
      ? req.query.token.trim()
      : null;
  const token = bearerToken || queryToken;

  if (!token) {
    throw new AppError('Autenticación requerida', 401);
  }

  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new AppError('Sesión inválida o expirada', 401);
  }
}

async function loadActiveUser(userId, exp = null) {
  const [rows] = await pool.query(
    'SELECT id, name, email, role, is_active FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  const user = rows[0];
  if (!user || !user.is_active) {
    throw new AppError('Usuario inactivo o no encontrado', 401);
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    is_active: Boolean(user.is_active),
    ...(exp ? { exp } : {}),
  };
}

export async function requireAuth(req, _res, next) {
  try {
    const payload = verifyToken(req, { allowQueryToken: false });
    req.user = await loadActiveUser(payload.id, payload.exp);
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  try {
    const payload = verifyToken(req, { allowQueryToken: false });
    req.user = await loadActiveUser(payload.id, payload.exp);
  } catch {
    req.user = null;
  }
  return next();
}

/**
 * Authenticates EventSource SSE connections via single-use ?ticket=, Authorization header, or legacy ?token=.
 */
export async function requireSseAuth(req, _res, next) {
  try {
    const queryTicket =
      typeof req.query?.ticket === 'string' && req.query.ticket.trim()
        ? req.query.ticket.trim()
        : null;

    if (queryTicket) {
      const ticketEntry = consumeSseTicket(queryTicket);
      if (!ticketEntry) {
        throw new AppError('Ticket SSE inválido o expirado', 401);
      }
      req.user = await loadActiveUser(ticketEntry.userId, ticketEntry.jwtExp);
      return next();
    }

    const payload = verifyToken(req, { allowQueryToken: true });
    req.user = await loadActiveUser(payload.id, payload.exp);
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Restricts route access to users with one of the permitted roles.
 * @param {...('admin'|'waiter'|'kitchen')} roles
 */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Autenticación requerida', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(`Acceso denegado para el rol "${req.user.role}"`, 403));
    }
    return next();
  };
}
