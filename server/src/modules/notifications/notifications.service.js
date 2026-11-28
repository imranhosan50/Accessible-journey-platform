import { z } from 'zod';
import { DEFAULT_PREFERENCES } from '@clearpath/shared';
import { store } from '../../repositories/store.js';

export const createNotificationSchema = z.object({
  userId: z.string().optional().nullable(),
  type: z.string().trim().min(2).max(60),
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(2).max(800),
  isDemo: z.boolean().optional().default(false)
});

export const subscribeSchema = z.object({
  subscription: z.object({
    endpoint: z.string().url().min(10),
    keys: z.object({
      p256dh: z.string().min(10),
      auth: z.string().min(10)
    })
  })
});

export async function listNotifications(userId) {
  return store.listNotifications({ userId });
}

export async function markRead(id, userId) {
  return store.markNotificationRead(id, userId);
}

export async function createNotification(input) {
  return store.createNotification(input);
}

export async function subscribe(userId, subscription) {
  return store.subscribePush(userId, subscription);
}

export const defaultPreferences = DEFAULT_PREFERENCES;
