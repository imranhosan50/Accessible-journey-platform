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
  data: z.string().min(100).max(Math.ceil(env.maxPhotoBytes * 1.4))
});

const isSaneDate = (value) => {
  const time = Date.parse(value);
  return !Number.isNaN(time) && time >= Date.UTC(2000, 0, 1) && time <= Date.now() + 24 * 60 * 60 * 1000;
};

export const createReportSchema = z.object({
  category: z.string().refine(isReportCategory, 'Choose a supported problem category.'),
  description: z.string().trim().min(10, 'Describe the problem in at least 10 characters.').max(1200),
  address: z.string().trim().max(240).optional().default(''),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  reportedAt: z.string().refine(isSaneDate, 'Enter a valid date and time.'),
  photo: photoSchema.optional()
}).refine(
  (value) => (value.latitude === undefined) === (value.longitude === undefined),
  { message: 'Provide both latitude and longitude, or neither.', path: ['latitude'] }
).refine(
  (value) => Boolean(value.address || value.latitude !== undefined),
  { message: 'Provide a location address or use the location button.', path: ['address'] }
);

export const listReportsSchema = z.object({
  lat: z.string().optional().transform((value) => (value === '' || value === undefined ? undefined : Number(value))).pipe(z.number().min(-90).max(90).optional()),
  lng: z.string().optional().transform((value) => (value === '' || value === undefined ? undefined : Number(value))).pipe(z.number().min(-180).max(180).optional()),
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

function hasImageSignature(buffer, mimeType) {
  if (mimeType === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP';
}

async function savePhoto(photo) {
  if (!photo) return null;
  const compact = photo.data.replace(/\s/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(compact)) throw badRequest('The photo is not valid base64 image data.');
  const buffer = Buffer.from(compact, 'base64');
  if (!buffer.length || buffer.length > env.maxPhotoBytes) {
    throw badRequest(`Photos must be smaller than ${Math.round(env.maxPhotoBytes / 1024 / 1024)} MB.`);
  }
  if (!hasImageSignature(buffer, photo.mimeType)) {
    throw badRequest('The photo does not match its declared image type.');
  }
  await fs.mkdir(env.uploadDir, { recursive: true });
  const fileName = `${slugId('img')}.${extensions[photo.mimeType]}`;
  const filePath = path.join(env.uploadDir, fileName);
  await fs.writeFile(filePath, buffer);
  return { url: `/uploads/${fileName}`, filePath };
}

export async function createReport(input, user) {
  const saved = await savePhoto(input.photo);
  try {
    return await store.createReport({
      reporterId: user?.id || null,
      reporterType: user ? 'user' : 'guest',
      category: input.category,
      description: input.description,
      reportedAt: input.reportedAt,
      photoUrl: saved?.url || null,
      location: {
        address: input.address || '',
        coordinates:
          input.latitude !== undefined
            ? { lat: input.latitude, lng: input.longitude }
            : null
      },
      status: 'pending'
    });
  } catch (error) {
    if (saved) await fs.unlink(saved.filePath).catch(() => {});
    throw error;
  }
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
  const report = await store.findReportForUpdate(id);
  if (!report) throw notFound('That report does not exist.');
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
