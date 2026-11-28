import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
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

// Only honor forwarded headers when a trusted reverse proxy is configured.
app.set('trust proxy', env.trustProxy);
app.disable('x-powered-by');
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false
}));

const allowedOrigins = new Set(env.clientOrigins);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin.replace(/\/$/, ''))) return callback(null, true);
    return callback(null, false);
  },
  credentials: true
}));

// Photo payloads are base64 inside JSON. The per-photo decode limit is
// enforced in reports.service.js; this is the outer request bound.
const bodyLimit = `${Math.max(2, Math.ceil((env.maxPhotoBytes * 1.4) / 1024 / 1024))}mb`;
app.use(express.json({ limit: bodyLimit }));
app.use(express.urlencoded({ extended: false, limit: bodyLimit }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ClearPath API', time: new Date().toISOString() });
});

app.use('/api', apiLimiter);
app.use('/api/config', configRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/maps', mapsRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/resources', resourcesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/ai', aiRoutes);

app.use('/uploads', express.static(env.uploadDir, { fallthrough: true, immutable: true, maxAge: '7d' }));
app.use('/api', notFoundHandler);

const clientDist = path.join(env.rootDir, 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
  app.get(/^\/(?!api|uploads).*/, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.type('text').send('ClearPath API is running. Start the client with npm run dev:client.');
  });
}

app.use(errorHandler);

export default app;
