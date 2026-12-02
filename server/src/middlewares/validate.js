import { AppError } from './auth.js';

/**
 * Validates req.body against a Zod schema and replaces req.body with parsed data.
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError(
          'Datos de entrada inválidos',
          400,
          parsed.error.issues.map((i) => ({
            field: i.path.join('.') || 'body',
            message: i.message,
          }))
        )
      );
    }
    req.body = parsed.data;
    return next();
  };
}

/**
 * Validates req.params against a Zod schema.
 */
export function validateParams(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      return next(
        new AppError(
          'Parámetros de ruta inválidos',
          400,
          parsed.error.issues.map((i) => ({
            field: i.path.join('.') || 'params',
            message: i.message,
          }))
        )
      );
    }
    req.params = parsed.data;
    return next();
  };
}
