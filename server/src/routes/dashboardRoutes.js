import { Router } from 'express';
import {
  handleClearWorkspaceData,
  handleGetDashboardStats,
} from '../controllers/dashboardController.js';

const router = Router();

router.get('/stats', handleGetDashboardStats);
router.delete('/clear-data', handleClearWorkspaceData);

export default router;
