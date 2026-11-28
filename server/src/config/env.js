import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(here, '../..');
const rootDir = path.resolve(serverDir, '..');

dotenv.config({ path: path.join(rootDir, '.env') });
dotenv.config({ path: path.join(serverDir, '.env') });

const numberFrom = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const csv = (value) =>
  (value || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: numberFrom(process.env.PORT, 4000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'clearpath-development-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mongodbUri: process.env.MONGODB_URI || '',
  moderatorEmails: csv(process.env.MODERATOR_EMAILS),
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  googleMapsBrowserKey: process.env.GOOGLE_MAPS_BROWSER_KEY || '',
  openWeatherApiKey: process.env.OPENWEATHERMAP_API_KEY || '',
  openWeatherOneCallEnabled: process.env.OPENWEATHERMAP_ONECALL_ENABLED === 'true',
  aiProvider: process.env.AI_PROVIDER || 'none',
  aiApiUrl: process.env.AI_API_URL || '',
  aiApiKey: process.env.AI_API_KEY || '',
  voiceProvider: process.env.VOICE_PROVIDER || 'none',
  webPushPublicKey: process.env.WEB_PUSH_PUBLIC_KEY || '',
  uploadDir: path.resolve(rootDir, process.env.UPLOAD_DIR || 'uploads'),
  maxPhotoBytes: numberFrom(process.env.MAX_PHOTO_BYTES, 5 * 1024 * 1024),
  rootDir,
  serverDir
};

export const isProduction = env.nodeEnv === 'production';

if (isProduction && env.jwtSecret.includes('change-me')) {
  console.warn('[ClearPath] JWT_SECRET is using the development fallback. Set a strong secret before production.');
}
