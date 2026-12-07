import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { pool } from './config/db.js';
import { validateSecurityConfig } from './middlewares/auth.js';
import { closeAllSseClients } from './realtime/sse.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

validateSecurityConfig();

const port = Number(process.env.PORT || 4000);
const app = createApp();

const server = app.listen(port, () => {
  console.log(`API Brava & Brasa escuchando en http://localhost:${port}`);
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Recibida señal ${signal}, cerrando servidor...`);

  const forceTimer = setTimeout(() => {
    console.error('Cierre forzado tras timeout de apagado.');
    process.exit(1);
  }, 10_000);
  forceTimer.unref();

  closeAllSseClients();
  server.close(async () => {
    try {
      await pool.end();
    } catch (err) {
      console.error('Error al cerrar pool MySQL:', err?.message || err);
    }
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
