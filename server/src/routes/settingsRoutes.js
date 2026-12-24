import { Router } from 'express';
import {
  handleGetHealth,
  handleGetSettingsStatus,
  handleTestAiConnection,
} from '../controllers/settingsController.js';
import { aiRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.get('/health', handleGetHealth);
router.get('/settings/status', handleGetSettingsStatus);
router.post('/settings/test-ai', aiRateLimiter, handleTestAiConnection);

export default router;
