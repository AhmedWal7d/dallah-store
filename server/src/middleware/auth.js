import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { ApiError, asyncHandler } from '../utils/http.js';

export const signToken = (user) =>
  jwt.sign({ sub: String(user.id), role: user.role, email: user.email }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

const readToken = (req) => {
  const header = req.headers.authorization || '';
  if (header.toLowerCase().startsWith('bearer ')) return header.slice(7).trim();
  return null;
};

const loadUser = async (id) => {
  const { rows } = await query(
    'SELECT id, email, full_name, phone, role, created_at FROM users WHERE id = $1',
    [id],
  );
  return rows[0] || null;
};

/** Attaches req.user when a valid token is present; never fails the request. */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = await loadUser(payload.sub);
  } catch {
    req.user = null;
  }
  return next();
});

export const requireAuth = asyncHandler(async (req, _res, next) => {
  if (!req.user) throw ApiError.unauthorized();
  return next();
});

export const requireAdmin = asyncHandler(async (req, _res, next) => {
  if (!req.user) throw ApiError.unauthorized();
  if (req.user.role !== 'admin') throw ApiError.forbidden();
  return next();
});
