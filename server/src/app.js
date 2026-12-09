import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './config/db.js';
import { registerSseClient } from './realtime/sse.js';
import { requireSseAuth } from './middlewares/auth.js';
import { globalApiLimiter, sseConnectLimiter } from './middlewares/rateLimit.js';
import { errorHandler } from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import menuRoutes from './routes/menu.routes.js';
import tablesRoutes from './routes/tables.routes.js';
import ordersRoutes from './routes/orders.routes.js';
import adminRoutes from './routes/admin.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const CLIENT_DIST_DIR = path.resolve(__dirname, '../../client/dist');
const DEV_CORS_ALLOWLIST = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4000',
  'http://127.0.0.1:4000',
];

function resolveTrustProxy() {
  const raw = process.env.TRUST_PROXY;
  if (!raw || raw === 'false') return false;
  if (raw === 'true') throw new Error('TRUST_PROXY requiere un número explícito de proxies de confianza');
  const num = Number(raw);
  return Number.isInteger(num) && num >= 0 ? num : false;
}

function buildCorsOptions() {
  const rawOrigins = process.env.CLIENT_ORIGIN?.trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd && !rawOrigins) {
    return {
      origin: false,
      credentials: true,
      exposedHeaders: ['Retry-After', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
    };
  }

  const allowlist = rawOrigins
    ? rawOrigins.split(',').map((s) => s.trim()).filter(Boolean)
    : DEV_CORS_ALLOWLIST;

  return {
    origin(origin, callback) {
      if (!origin || allowlist.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    exposedHeaders: ['Retry-After', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
  };
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', resolveTrustProxy());

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'https:'],
          mediaSrc: ["'self'"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
    })
  );

  app.use(cors(buildCorsOptions()));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  }, globalApiLimiter);

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      return res.json({ ok: true, db: 'connected', ts: new Date().toISOString() });
    } catch {
      return res.status(503).json({ ok: false, db: 'disconnected', ts: new Date().toISOString() });
    }
  });

  app.get('/api/events', sseConnectLimiter, requireSseAuth, registerSseClient);
  app.use('/api/auth', authRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/tables', tablesRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Ruta de API no encontrada' });
  });

  // Serve compiled Vite production bundle when client/dist is built
  if (process.env.NODE_ENV !== 'test' && fs.existsSync(path.join(CLIENT_DIST_DIR, 'index.html'))) {
    app.use(
      express.static(CLIENT_DIST_DIR, {
        maxAge: '1d',
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json({ ok: false, error: 'Ruta de API no encontrada' });
    });
  }

  app.use(errorHandler);
  return app;
}
