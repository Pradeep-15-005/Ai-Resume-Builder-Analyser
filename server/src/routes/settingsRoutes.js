import { Router } from 'express';
import {
  handleGetHealth,
  handleGetSettingsStatus,
  handleListAvailableModels,
  handleTestAiConnection,
} from '../controllers/settingsController.js';
import { aiRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.get('/health', handleGetHealth);
router.get('/settings/status', handleGetSettingsStatus);
router.get('/settings/models', aiRateLimiter, handleListAvailableModels);
router.post('/settings/test-ai', aiRateLimiter, handleTestAiConnection);

export default router;
