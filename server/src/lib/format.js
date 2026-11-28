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
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

export function cleanText(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}
