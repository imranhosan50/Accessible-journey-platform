import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { getWeather, unavailableWeather } from './weather.service.js';

const router = Router();

const coordinate = (min, max) => z.string().optional()
  .transform((value) => (value === '' || value === undefined ? undefined : Number(value)))
  .pipe(z.number().min(min).max(max).optional());

const querySchema = z.object({
  lat: coordinate(-90, 90),
  lng: coordinate(-180, 180)
});

router.get('/', validate(querySchema, 'query'), asyncHandler(async (req, res) => {
  const { lat, lng } = req.validated.query;
  if (lat === undefined || lng === undefined) {
    return res.json(unavailableWeather('Provide a latitude and longitude to request live weather.'));
  }
  res.json(await getWeather(lat, lng));
}));

export default router;
