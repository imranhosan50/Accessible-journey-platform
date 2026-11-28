import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { authActionLimiter, writeLimiter } from '../../middleware/rateLimit.js';
import { publicUser } from '../../lib/format.js';
import { store } from '../../repositories/store.js';
import { loginSchema, login, registerSchema, register, preferencesSchema, updatePreferences } from './auth.service.js';

const router = Router();

router.post('/register', authActionLimiter, validate(registerSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await register(req.validated.body));
}));

router.post('/login', authActionLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
  res.json(await login(req.validated.body));
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await store.findUserById(req.user.id);
  if (!user) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Account not found.' } });
  res.json({ user: publicUser(user) });
}));

router.patch('/preferences', requireAuth, writeLimiter, validate(preferencesSchema), asyncHandler(async (req, res) => {
  const user = await updatePreferences(req.user.id, req.validated.body);
  res.json({ user });
}));

export default router;
