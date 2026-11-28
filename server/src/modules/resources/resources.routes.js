import { Router } from 'express';
import { resources, resourceSources } from './resources.data.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ items: resources, sources: resourceSources, reviewedAt: '2026-11-28' });
});

router.get('/:id', (req, res) => {
  const item = resources.find((resource) => resource.id === req.params.id);
  if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Resource not found.' } });
  res.json({ item });
});

export default router;
