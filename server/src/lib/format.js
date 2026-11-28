import { randomBytes } from 'node:crypto';

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id || user._id?.toString(),
    name: user.name,
    email: user.email,
    role: user.role || 'user',
    preferences: user.preferences || {},
    createdAt: user.createdAt
  };
}

export function slugId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${randomBytes(6).toString('hex')}`;
}

export function cleanText(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}
