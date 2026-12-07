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

/**
 * Validates req.query against a Zod schema, rejecting HTTP Parameter Pollution (array values).
 * Stores the validated result on req.validatedQuery.
 */
export function validateQuery(schema) {
  return (req, _res, next) => {
    const duplicateFields = Object.entries(req.query || {})
      .filter(([, value]) => Array.isArray(value))
      .map(([key]) => ({
        field: key,
        message: 'Parámetros duplicados no permitidos',
      }));

    if (duplicateFields.length > 0) {
      return next(new AppError('Parámetros de consulta inválidos', 400, duplicateFields));
    }

    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(
        new AppError(
          'Parámetros de consulta inválidos',
          400,
          parsed.error.issues.map((i) => ({
            field: i.path.join('.') || 'query',
            message: i.message,
          }))
        )
      );
    }

    req.validatedQuery = parsed.data;
    return next();
  };
}
