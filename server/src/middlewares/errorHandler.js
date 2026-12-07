import { AppError } from './auth.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    if (err.retryAfter) {
      res.setHeader('Retry-After', String(err.retryAfter));
    }
    return res.status(err.statusCode).json({
      ok: false,
      error: err.message,
      ...(err.retryAfter ? { retryAfter: err.retryAfter } : {}),
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Express body-parser errors
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      ok: false,
      error: 'JSON malformado en el cuerpo de la solicitud',
    });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      ok: false,
      error: 'El cuerpo de la solicitud excede el tamaño máximo permitido',
    });
  }

  // MySQL constraint & transient errors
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
  if (err?.code === 'ER_DATA_TOO_LONG') {
    return res.status(400).json({
      ok: false,
      error: 'Uno de los campos excede la longitud máxima permitida',
    });
  }
  if (err?.code === 'ER_LOCK_DEADLOCK' || err?.code === 'ER_LOCK_WAIT_TIMEOUT') {
    return res.status(503).json({
      ok: false,
      error: 'Conflicto temporal de concurrencia, intenta nuevamente',
    });
  }
  if (err?.code === 'ECONNREFUSED' || err?.code === 'PROTOCOL_CONNECTION_LOST') {
    return res.status(503).json({
      ok: false,
      error: 'Base de datos temporalmente no disponible',
    });
  }

  if (process.env.NODE_ENV === 'production') {
    console.error('[API Error]', err?.message || 'Internal Server Error');
  } else {
    console.error('[API Error]', err);
  }

  return res.status(500).json({
    ok: false,
    error: 'Error interno del servidor',
  });
}
