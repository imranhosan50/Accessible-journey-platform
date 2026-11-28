import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { forbidden, unauthorized } from '../lib/HttpError.js';
import { store } from '../repositories/store.js';

function claimsFrom(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  if (!payload?.sub) throw new Error('Token has no subject.');
  return payload;
}

export async function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (token) {
    try {
      const payload = claimsFrom(token);
      // Always read the current account: stale or revoked roles must not be
      // trusted from a JWT that is valid for several days.
      const user = await store.findUserById(payload.sub);
      if (user) req.user = { id: user.id || user._id?.toString(), email: user.email, role: user.role || 'user' };
    } catch {
      // An invalid optional token is ignored, never trusted.
    }
  }
  next();
}

export async function requireAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next(unauthorized('Please sign in to continue.'));
  try {
    const payload = claimsFrom(token);
    const user = await store.findUserById(payload.sub);
    if (!user) return next(unauthorized('Account not found. Please sign in again.'));
    req.user = { id: user.id || user._id?.toString(), email: user.email, role: user.role || 'user' };
    return next();
  } catch {
    return next(unauthorized('Your session expired. Please sign in again.'));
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
