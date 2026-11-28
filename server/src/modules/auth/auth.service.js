import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { DEFAULT_PREFERENCES } from '@clearpath/shared';
import { env } from '../../config/env.js';
import { conflict, unauthorized } from '../../lib/HttpError.js';
import { store } from '../../repositories/store.js';
import { publicUser } from '../../lib/format.js';
import { signToken } from '../../middleware/auth.js';

const emailField = z.string().trim().min(5).max(160).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.');
const preferenceFields = {
  wheelchairAccessible: z.boolean().optional(),
  avoidStairs: z.boolean().optional(),
  avoidBrokenFootpaths: z.boolean().optional(),
  preferAccessibleCrossings: z.boolean().optional(),
  pedestrianFriendly: z.boolean().optional(),
  language: z.enum(['en', 'bn']).optional()
};

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailField,
  password: z.string().min(8).max(128),
  preferences: z.object(preferenceFields).optional()
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1).max(128)
});

export const preferencesSchema = z.object(preferenceFields).strict();

export async function register(input) {
  const email = input.email.toLowerCase();
  if (await store.findUserByEmail(email)) throw conflict('An account with that email already exists.');
  const role = env.moderatorEmails.includes(email) ? 'moderator' : 'user';
  const user = await store.createUser({
    name: input.name,
    email,
    passwordHash: await bcrypt.hash(input.password, 12),
    role,
    preferences: { ...DEFAULT_PREFERENCES, ...(input.preferences || {}) }
  });
  return { token: signToken(user), user: publicUser(user) };
}

export async function login(input) {
  const user = await store.findUserByEmail(input.email.toLowerCase());
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw unauthorized('Email or password is incorrect.');
  }
  return { token: signToken(user), user: publicUser(user) };
}

export async function updatePreferences(userId, input) {
  const user = await store.findUserById(userId);
  if (!user) throw unauthorized('Account not found. Please sign in again.');
  const updated = await store.updateUser(userId, {
    preferences: { ...DEFAULT_PREFERENCES, ...(user.preferences || {}), ...input }
  });
  return publicUser(updated);
}
