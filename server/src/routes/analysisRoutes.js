import { Router } from 'express';
import {
  handleAnalyzeResume,
  handleAtsScore,
  handleDeleteAnalysis,
  handleListAnalysisHistory,
  handleUploadAndExtract,
} from '../controllers/analysisController.js';
import {
  handleDeleteJobMatch,
  handleJobMatch,
  handleListJobMatches,
} from '../controllers/jobMatchController.js';
import { aiRateLimiter } from '../middleware/rateLimit.js';
import { uploadResumeMiddleware } from '../middleware/upload.js';

const router = Router();

router.post('/upload', uploadResumeMiddleware, handleUploadAndExtract);
router.post('/analyze', aiRateLimiter, handleAnalyzeResume);
router.post('/ats', handleAtsScore);
router.get('/history', handleListAnalysisHistory);
router.delete('/history/:id', handleDeleteAnalysis);

router.post('/job-match', aiRateLimiter, handleJobMatch);
router.get('/job-match/history', handleListJobMatches);
router.delete('/job-match/history/:id', handleDeleteJobMatch);

export default router;
