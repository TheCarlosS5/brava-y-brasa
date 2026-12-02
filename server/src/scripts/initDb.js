import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export async function initDatabase(targetDbName = process.env.DB_NAME || 'restaurant_db') {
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  initDatabase().catch((err) => {
    console.error('Error al inicializar la base de datos:', err);
    process.exit(1);
  });
}
