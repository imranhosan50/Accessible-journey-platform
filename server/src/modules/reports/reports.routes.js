import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { optionalAuth, requireAuth, requireModerator } from '../../middleware/auth.js';
import { writeLimiter } from '../../middleware/rateLimit.js';
import {
  createReportSchema,
  listReportsSchema,
  statusSchema,
  createReport,
  listReports,
  getReport,
  updateReportStatus
} from './reports.service.js';

const router = Router();

router.get('/', validate(listReportsSchema, 'query'), asyncHandler(async (req, res) => {
  res.json({ reports: await listReports(req.validated.query) });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  res.json({ report: await getReport(req.params.id) });
}));

router.post('/', writeLimiter, optionalAuth, validate(createReportSchema), asyncHandler(async (req, res) => {
  const report = await createReport(req.validated.body, req.user);
  res.status(201).json({ report });
}));

router.patch('/:id/status', requireAuth, requireModerator, writeLimiter, validate(statusSchema), asyncHandler(async (req, res) => {
  const report = await updateReportStatus(req.params.id, req.validated.body.status, req.user.id);
  res.json({ report });
}));

export default router;
