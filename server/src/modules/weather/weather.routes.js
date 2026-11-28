import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { getWeather, unavailableWeather } from './weather.service.js';

const router = Router();

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional()
});

router.get('/', validate(querySchema, 'query'), asyncHandler(async (req, res) => {
  const { lat, lng } = req.validated.query;
  if (lat === undefined || lng === undefined) {
    return res.json(unavailableWeather('Provide a latitude and longitude to request live weather.'));
  }
  res.json(await getWeather(lat, lng));
}));

export default router;
