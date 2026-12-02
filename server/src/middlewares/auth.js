import jwt from 'jsonwebtoken';

export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Verifies Bearer JWT token from Authorization header (or ?token= for SSE EventSource when permitted).
 */
function verifyToken(req, { allowQueryToken = false } = {}) {
  const header = req.headers.authorization || '';
  const bearerToken = header.startsWith('Bearer ') ? header.slice(7) : null;
  const queryToken =
    allowQueryToken && typeof req.query?.token === 'string' && req.query.token.trim()
      ? req.query.token.trim()
      : null;
  const token = bearerToken || queryToken;

  if (!token) {
    throw new AppError('Autenticación requerida', 401);
  }

  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError('Sesión inválida o expirada', 401);
  }
}

export function requireAuth(req, _res, next) {
  try {
    req.user = verifyToken(req, { allowQueryToken: false });
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Authenticates EventSource SSE connections via Authorization header or ?token=<jwt>.
 */
export function requireSseAuth(req, _res, next) {
  try {
    req.user = verifyToken(req, { allowQueryToken: true });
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
