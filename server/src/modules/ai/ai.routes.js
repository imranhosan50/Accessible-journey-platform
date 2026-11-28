import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { externalApiLimiter } from '../../middleware/rateLimit.js';
import { analyzeSchema, analyzeImage, aiStatus } from './ai.service.js';

const router = Router();

router.get('/status', (_req, res) => res.json(aiStatus()));

router.post('/analyze', externalApiLimiter, validate(analyzeSchema), asyncHandler(async (req, res) => {
  res.json(await analyzeImage(req.validated.body));
}));

export default router;
