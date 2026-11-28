import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import configRoutes from './modules/config/config.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import mapsRoutes from './modules/maps/maps.routes.js';
import weatherRoutes from './modules/weather/weather.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import resourcesRoutes from './modules/resources/resources.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false
}));
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: false, limit: '12mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a moment.' } }
});

const writeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many submissions. Please try again later.' } }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ClearPath API', time: new Date().toISOString() });
});

app.use('/api', apiLimiter);
app.use('/api/config', configRoutes);
app.use('/api/auth', writeLimiter, authRoutes);
app.use('/api/maps', mapsRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/resources', resourcesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/ai', aiRoutes);

app.use('/uploads', express.static(env.uploadDir, { fallthrough: true }));
app.use('/api', notFoundHandler);

const clientDist = path.join(env.rootDir, 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api|uploads).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.type('text').send('ClearPath API is running. Start the client with npm run dev:client.');
  });
}

app.use(errorHandler);

export default app;
