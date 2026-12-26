import { config, getAiConfigStatus } from '../config.js';
import { listAvailableModels, testAiConnection } from '../services/aiService.js';

export function handleGetHealth(_req, res) {
  return res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    ai: getAiConfigStatus(),
    maxUploadMb: config.maxUploadMb,
  });
}

export function handleGetSettingsStatus(_req, res) {
  return res.json({
    workspaceMode: 'single-user-local',
    database: 'SQLite (built-in node:sqlite)',
    maxUploadMb: config.maxUploadMb,
    aiRateLimitPerMin: config.aiRateLimitPerMin,
    ai: getAiConfigStatus(),
  });
}

export async function handleTestAiConnection(_req, res, next) {
  try {
    const result = await testAiConnection();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function handleListAvailableModels(_req, res, next) {
  try {
    const result = await listAvailableModels();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
