import { AppError } from './auth.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      ok: false,
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // MySQL constraint mapping
  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      ok: false,
      error: 'Ya existe un registro con ese identificador único',
    });
  }
  if (err?.code === 'ER_NO_REFERENCED_ROW_2' || err?.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({
      ok: false,
      error: 'No se puede completar la operación porque existen registros relacionados',
    });
  }
  if (err?.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({
      ok: false,
      error: 'Los valores no cumplen las restricciones de integridad de la base de datos',
    });
  }

  console.error('[API Error]', err);
  return res.status(500).json({
    ok: false,
    error: 'Error interno del servidor',
  });
}
