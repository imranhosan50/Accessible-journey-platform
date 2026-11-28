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

const rawOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

const parseTrustProxy = (value) => {
  if (!value) return false;
  if (value === 'true') return 1;
  if (value === 'false') return false;
  const numeric = Number(value);
  if (Number.isInteger(numeric) && numeric >= 0) return numeric;
  return csv(value);
};

const configuredSecret = process.env.JWT_SECRET || '';
const jwtSecret = configuredSecret || 'clearpath-development-secret-change-me';
const weakSecret = jwtSecret.length < 32 || /change-me|replace-with|example|your[-_ ]?(secret|key)/i.test(jwtSecret);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: numberFrom(process.env.PORT, 4000),
  clientOrigins: rawOrigins,
  clientUrl: rawOrigins[0] || 'http://localhost:5173',
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mongodbUri: process.env.MONGODB_URI || '',
  allowJsonStoreInProduction: process.env.ALLOW_JSON_STORE === 'true',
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
  uploadDir: path.resolve(rootDir, process.env.UPLOAD_DIR || 'server/uploads'),
  maxPhotoBytes: numberFrom(process.env.MAX_PHOTO_BYTES, 5 * 1024 * 1024),
  rootDir,
  serverDir
};

export const isProduction = env.nodeEnv === 'production';

if (env.clientOrigins.includes('*')) {
  throw new Error('[ClearPath] CLIENT_URL must list explicit origins; "*" is not allowed with credentialed requests.');
}

if (isProduction) {
  const problems = [];
  if (weakSecret) problems.push('JWT_SECRET must be a unique random value of at least 32 characters.');
  if (!env.mongodbUri && !env.allowJsonStoreInProduction) {
    problems.push('MONGODB_URI is required in production (set ALLOW_JSON_STORE=true only for a temporary single-instance preview).');
  }
  if (problems.length) {
    throw new Error(`[ClearPath] Refusing to start with an unsafe production configuration:\n- ${problems.join('\n- ')}`);
  }
} else if (weakSecret) {
  console.warn('[ClearPath] Development fallback JWT secret in use. Set JWT_SECRET before deploying.');
}

if (!env.mongodbUri) {
  console.warn('[ClearPath] Using the local JSON store. It is intended for development only and does not persist on ephemeral hosts.');
}
