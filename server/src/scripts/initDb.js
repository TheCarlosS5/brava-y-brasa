import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export async function initDatabase(targetDbName = process.env.DB_NAME || 'restaurant_db') {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.ALLOW_PROD_DB_RESET !== 'true'
  ) {
    throw new Error(
      'Reinicialización destructiva de base de datos bloqueada en producción (usa ALLOW_PROD_DB_RESET=true si es intencional).'
    );
  }

  if (!/^[a-zA-Z0-9_]+$/.test(targetDbName)) {
    throw new Error(`Nombre de base de datos inválido: ${targetDbName}`);
  }

  const rootDir = path.resolve(__dirname, '../../..');
  let schemaSql = await fs.readFile(path.join(rootDir, 'database', 'schema.sql'), 'utf8');
  let seedSql = await fs.readFile(path.join(rootDir, 'database', 'seed.sql'), 'utf8');

  if (targetDbName !== 'restaurant_db') {
    schemaSql = schemaSql.replace(/\brestaurant_db\b/g, targetDbName);
    seedSql = seedSql.replace(/\brestaurant_db\b/g, targetDbName);
  }

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    multipleStatements: true,
  });

  try {
    await conn.query(schemaSql);
    await conn.query(seedSql);
    console.log(`Base de datos ${targetDbName} inicializada y poblada correctamente.`);
  } finally {
    await conn.end();
  }
}

const currentFile = fileURLToPath(import.meta.url);
const entryFile = process.argv[1] ? path.resolve(process.argv[1]) : '';
const isMain =
  process.platform === 'win32'
    ? entryFile.toLowerCase() === currentFile.toLowerCase()
    : entryFile === currentFile;

if (isMain) {
  initDatabase().catch((err) => {
    console.error('Error al inicializar la base de datos:', err);
    process.exit(1);
  });
}
