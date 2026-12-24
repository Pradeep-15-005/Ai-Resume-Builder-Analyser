import { clearAllWorkspaceData, getDashboardStats } from '../database/resumeRepository.js';

export function handleGetDashboardStats(_req, res) {
  const stats = getDashboardStats();
  return res.json(stats);
}

export function handleClearWorkspaceData(_req, res) {
  const result = clearAllWorkspaceData();
  return res.json(result);
}
