import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { AppError } from '../middlewares/auth.js';
import {
  checkEmailLockout,
  clearFailedLogin,
  recordFailedLogin,
} from '../middlewares/rateLimit.js';

// Precomputed dummy hash to equalize bcrypt comparison timing for non-existent/inactive emails
const DUMMY_BCRYPT_HASH = bcrypt.hashSync('dummy-password-timing-guard', 10);

export async function loginUser({ email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  checkEmailLockout(normalizedEmail);

  const [rows] = await pool.query(
    'SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = ? LIMIT 1',
    [normalizedEmail]
  );

  const user = rows[0];
  const hashToCompare = user?.password_hash || DUMMY_BCRYPT_HASH;
  const valid = await bcrypt.compare(password, hashToCompare);

  if (!user || !user.is_active || !valid) {
    recordFailedLogin(normalizedEmail);
    throw new AppError('Credenciales inválidas', 401);
  }

  clearFailedLogin(normalizedEmail);

  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export async function getUserProfile(userId) {
  const [rows] = await pool.query(
    'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  if (!rows[0] || !rows[0].is_active) {
    throw new AppError('Usuario no encontrado', 404);
  }
  return rows[0];
}
