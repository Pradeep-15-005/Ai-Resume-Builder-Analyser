import { config } from '../config.js';

const buckets = new Map();

export function aiRateLimiter(req, res, next) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxRequests = config.aiRateLimitPerMin;
  const key = req.ip || 'local';

  let entry = buckets.get(key);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs };
    buckets.set(key, entry);
  }

  entry.count += 1;
  res.setHeader('X-RateLimit-Limit', String(maxRequests));
  res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - entry.count)));

  if (entry.count > maxRequests) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      error: `Too many AI requests. Please wait ${retryAfterSec} seconds before trying again.`,
      code: 'RATE_LIMITED',
    });
  }

  return next();
}
