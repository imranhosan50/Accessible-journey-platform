import { Router } from 'express';
import { env } from '../../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    integrations: {
      googleMaps: {
        configured: Boolean(env.googleMapsApiKey && env.googleMapsBrowserKey),
        browserKey: env.googleMapsBrowserKey || null,
        serverDirections: Boolean(env.googleMapsApiKey)
      },
      weather: { configured: Boolean(env.openWeatherApiKey), alertsConfigured: Boolean(env.openWeatherOneCallEnabled) },
      ai: { configured: env.aiProvider !== 'none' && Boolean(env.aiApiUrl) },
      voice: { browserApi: true, cloudProviderConfigured: env.voiceProvider !== 'none' },
      webPush: { configured: Boolean(env.webPushPublicKey), publicKey: env.webPushPublicKey || null }
    },
    dataStore: env.mongodbUri ? 'mongodb' : 'local-json-development',
    mode: env.nodeEnv
  });
});

export default router;
