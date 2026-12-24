import { Router } from 'express';
import {
  handleEnhanceContent,
  handleGenerateSummary,
  handleSuggestSkills,
} from '../controllers/aiController.js';
import { aiRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(aiRateLimiter);
router.post('/summary', handleGenerateSummary);
router.post('/enhance', handleEnhanceContent);
router.post('/skills-suggest', handleSuggestSkills);

export default router;
