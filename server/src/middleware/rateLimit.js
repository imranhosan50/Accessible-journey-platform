import { rateLimit } from 'express-rate-limit';

const limited = (message) => ({ error: { code: 'RATE_LIMITED', message } });

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: limited('Too many requests. Please wait a moment.')
});

// Credential endpoints are intentionally strict: they are cheap for us and
// frequently targeted by credential-stuffing.
export const authActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: limited('Too many sign-in attempts. Please try again later.')
});

// Guest submissions include photo uploads and a database write.
export const writeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: limited('Too many submissions. Please try again later.')
});

// Directions, geocoding and AI analysis can trigger billable third-party calls.
export const externalApiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: limited('Too many routing or analysis requests. Please try again later.')
});
