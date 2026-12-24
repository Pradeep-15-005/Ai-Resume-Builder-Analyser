import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..');
const PROJECT_ROOT = path.resolve(SERVER_ROOT, '..');

// Load .env from server/.env first, then root .env (without overriding existing env vars)
const serverEnvPath = path.join(SERVER_ROOT, '.env');
const rootEnvPath = path.join(PROJECT_ROOT, '.env');
if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
}
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}

function resolveDatabasePath() {
  const configured = process.env.DATABASE_PATH?.trim();
  if (!configured) {
    return path.join(SERVER_ROOT, 'data', 'resume_studio.sqlite');
  }
  return path.isAbsolute(configured) ? configured : path.resolve(SERVER_ROOT, configured);
}

function parsePositiveInt(val, fallback) {
  const n = Number.parseInt(String(val ?? ''), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const config = {
  port: parsePositiveInt(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databasePath: resolveDatabasePath(),
  uploadsDir: path.join(SERVER_ROOT, 'uploads'),
  maxUploadBytes: parsePositiveInt(process.env.MAX_UPLOAD_MB, 5) * 1024 * 1024,
  maxUploadMb: parsePositiveInt(process.env.MAX_UPLOAD_MB, 5),
  aiRateLimitPerMin: parsePositiveInt(process.env.AI_RATE_LIMIT_PER_MIN, 20),
  ai: {
    provider: (process.env.AI_PROVIDER || '').trim().toLowerCase(),
    model: (process.env.AI_MODEL || '').trim(),
    apiKey: (process.env.AI_API_KEY || '').trim(),
    baseUrl: (process.env.AI_BASE_URL || '').trim().replace(/\/+$/, ''),
  },
};

export function getAiConfigStatus() {
  const { provider, model, apiKey, baseUrl } = config.ai;
  const supportedProviders = ['gemini', 'openai'];
  const providerSupported = supportedProviders.includes(provider);
  const missing = [];

  if (!provider) missing.push('AI_PROVIDER');
  else if (!providerSupported) missing.push('AI_PROVIDER (must be "gemini" or "openai")');
  if (!model) missing.push('AI_MODEL');
  if (!apiKey) missing.push('AI_API_KEY');

  let baseUrlHost = null;
  if (baseUrl) {
    try {
      baseUrlHost = new URL(baseUrl).host;
    } catch {
      baseUrlHost = 'invalid-url';
    }
  } else if (provider === 'gemini') {
    baseUrlHost = 'generativelanguage.googleapis.com';
  } else if (provider === 'openai') {
    baseUrlHost = 'api.openai.com';
  }

  return {
    configured: missing.length === 0,
    provider: provider || null,
    providerSupported,
    model: model || null,
    hasApiKey: Boolean(apiKey),
    baseUrlHost,
    missingFields: missing,
    supportedProviders,
  };
}

export function reloadAiConfig() {
  // Helper for tests if env vars are mutated
  config.ai.provider = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  config.ai.model = (process.env.AI_MODEL || '').trim();
  config.ai.apiKey = (process.env.AI_API_KEY || '').trim();
  config.ai.baseUrl = (process.env.AI_BASE_URL || '').trim().replace(/\/+$/, '');
}
