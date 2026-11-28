import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { optionalAuth, requireAuth, requireModerator } from '../../middleware/auth.js';
import { env } from '../../config/env.js';
import { writeLimiter } from '../../middleware/rateLimit.js';
import {
  createNotificationSchema,
  subscribeSchema,
  listNotifications,
  markRead,
  createNotification,
  subscribe
} from './notifications.service.js';

const router = Router();

router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  res.json({ notifications: await listNotifications(req.user?.id || null) });
}));

router.patch('/:id/read', requireAuth, asyncHandler(async (req, res) => {
  const notification = await markRead(req.params.id, req.user.id);
  if (!notification) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Notification not found.' } });
  res.json({ notification });
}));

router.post('/', requireAuth, requireModerator, writeLimiter, validate(createNotificationSchema), asyncHandler(async (req, res) => {
  res.status(201).json({ notification: await createNotification(req.validated.body) });
}));

router.post('/subscribe', requireAuth, writeLimiter, validate(subscribeSchema), asyncHandler(async (req, res) => {
  if (!env.webPushPublicKey) {
    return res.status(501).json({
      error: { code: 'NOT_CONFIGURED', message: 'Web push is not configured. Set WEB_PUSH_PUBLIC_KEY to activate subscriptions.' }
    });
  }
  await subscribe(req.user.id, req.validated.body.subscription);
  res.status(201).json({ subscribed: true });
}));

export default router;
