import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { directionsSchema, geocodeSchema, getDirections, geocodeAddress } from './maps.service.js';

const router = Router();

router.post('/directions', validate(directionsSchema), asyncHandler(async (req, res) => {
  res.json(await getDirections(req.validated.body));
}));

router.get('/geocode', validate(geocodeSchema, 'query'), asyncHandler(async (req, res) => {
  const result = await geocodeAddress(req.validated.query.address);
  if (!result) return res.json({ result: null });
  res.json({ result });
}));

export default router;
