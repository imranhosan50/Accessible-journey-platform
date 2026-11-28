import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { isReportCategory, isReportStatus } from '@clearpath/shared';
import { env } from '../../config/env.js';
import { badRequest, notFound } from '../../lib/HttpError.js';
import { haversineKm } from '../../lib/geo.js';
import { slugId } from '../../lib/format.js';
import { store } from '../../repositories/store.js';

const photoSchema = z.object({
  name: z.string().max(180).optional().default('photo'),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  data: z.string().min(100).max(8_000_000)
});

export const createReportSchema = z.object({
  category: z.string().refine(isReportCategory, 'Choose a supported problem category.'),
  description: z.string().trim().min(10, 'Describe the problem in at least 10 characters.').max(1200),
  address: z.string().trim().max(240).optional().default(''),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  reportedAt: z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date and time.'),
  photo: photoSchema.optional()
}).refine(
  (value) => (value.latitude === undefined) === (value.longitude === undefined),
  { message: 'Provide both latitude and longitude, or neither.', path: ['latitude'] }
).refine(
  (value) => Boolean(value.address || value.latitude !== undefined),
  { message: 'Provide a location address or use the location button.', path: ['address'] }
);

export const listReportsSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(0.1).max(50).optional().default(10),
  status: z.string().refine((value) => !value || isReportStatus(value)).optional(),
  category: z.string().refine((value) => !value || isReportCategory(value)).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50)
});

export const statusSchema = z.object({
  status: z.string().refine(isReportStatus, 'Choose pending, verified or resolved.')
});

const extensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

async function savePhoto(photo) {
  if (!photo) return null;
  const compact = photo.data.replace(/\s/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(compact)) throw badRequest('The photo is not valid base64 image data.');
  const buffer = Buffer.from(compact, 'base64');
  if (!buffer.length || buffer.length > env.maxPhotoBytes) {
    throw badRequest(`Photos must be smaller than ${Math.round(env.maxPhotoBytes / 1024 / 1024)} MB.`);
  }
  await fs.mkdir(env.uploadDir, { recursive: true });
  const fileName = `${slugId('img')}.${extensions[photo.mimeType]}`;
  await fs.writeFile(path.join(env.uploadDir, fileName), buffer);
  return `/uploads/${fileName}`;
}

export async function createReport(input, user) {
  const photoUrl = await savePhoto(input.photo);
  const report = await store.createReport({
    reporterId: user?.id || null,
    reporterType: user ? 'user' : 'guest',
    category: input.category,
    description: input.description,
    reportedAt: input.reportedAt,
    photoUrl,
    location: {
      address: input.address || '',
      coordinates:
        input.latitude !== undefined
          ? { lat: input.latitude, lng: input.longitude }
          : null
    },
    status: 'pending'
  });
  return report;
}

export async function listReports(filters) {
  const reports = await store.listReports({
    status: filters.status,
    category: filters.category,
    limit: filters.limit
  });
  if (filters.lat === undefined || filters.lng === undefined) return reports;
  const point = { lat: filters.lat, lng: filters.lng };
  return reports.filter((report) => {
    const coords = report.location?.coordinates;
    return coords && haversineKm(point, coords) <= filters.radiusKm;
  });
}

export async function getReport(id) {
  const report = await store.findReportById(id);
  if (!report) throw notFound('That report does not exist.');
  return report;
}

export async function updateReportStatus(id, status, moderatorId) {
  const report = await getReport(id);
  const updated = await store.updateReport(id, {
    status,
    verifiedBy: status === 'pending' ? null : moderatorId
  });
  await store.createNotification({
    userId: report.reporterId || null,
    type: 'report_update',
    title: `Report marked ${status}`,
    body: `A report you submitted or follow is now ${status}.`,
    isDemo: false,
    data: { reportId: id, status }
  });
  return updated;
}
