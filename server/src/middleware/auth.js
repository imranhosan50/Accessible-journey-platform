import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { forbidden, unauthorized } from '../lib/HttpError.js';
import { store } from '../repositories/store.js';

export function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (token) {
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      req.user = { id: payload.sub, email: payload.email, role: payload.role };
    } catch {
      // An invalid optional token is ignored, never trusted.
    }
  }
  next();
}

export function requireAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next(unauthorized('Please sign in to continue.'));
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch {
    next(unauthorized('Your session expired. Please sign in again.'));
  }
}

export function requireModerator(req, _res, next) {
  if (!req.user) return next(unauthorized('Please sign in to continue.'));
  if (req.user.role !== 'moderator') return next(forbidden('Moderator access is required.'));
  next();
}

export function signToken(user) {
  return jwt.sign(
    { sub: user.id || user._id?.toString(), email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

export async function attachFreshUser(req, _res, next) {
  if (!req.user?.id) return next();
  const user = await store.findUserById(req.user.id);
  if (user) req.user.role = user.role || 'user';
  next();
}
