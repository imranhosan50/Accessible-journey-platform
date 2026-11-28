import { z } from 'zod';
import { env } from '../../config/env.js';
import { serviceUnavailable } from '../../lib/HttpError.js';

export const analyzeSchema = z.object({
  image: z.object({
    name: z.string().max(180).optional().default('road-image'),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
    data: z.string().min(100).max(8_000_000)
  })
});

export function aiStatus() {
  const configured = env.aiProvider !== 'none' && Boolean(env.aiApiUrl);
  return {
    configured,
    status: configured ? 'connected' : 'not_configured',
    note: configured
      ? 'A generic image-analysis adapter is configured. Results must still be reviewed by a person.'
      : 'No image-analysis model or API is connected. Uploads are not analysed.'
  };
}

export async function analyzeImage(input) {
  if (!aiStatus().configured) return { status: 'not_configured', ...aiStatus(), detections: [] };

  try {
    const response = await fetch(env.aiApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(env.aiApiKey ? { Authorization: `Bearer ${env.aiApiKey}` } : {})
      },
      body: JSON.stringify({
        image: input.image.data,
        mimeType: input.image.mimeType,
        name: input.image.name
      }),
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error(`Analysis provider returned ${response.status}.`);
    const result = await response.json();
    const detections = Array.isArray(result.detections) ? result.detections : [];
    return {
      status: 'live',
      configured: true,
      source: env.aiProvider,
      reviewRequired: true,
      detections: detections.map((item) => ({
        label: String(item.label || 'Unlabelled observation'),
        category: String(item.category || 'other'),
        confidence: typeof item.confidence === 'number' ? item.confidence : null
      }))
    };
  } catch (error) {
    console.error('[ClearPath] Image analysis provider failed:', error);
    throw serviceUnavailable('The image-analysis provider could not complete the request.');
  }
}
