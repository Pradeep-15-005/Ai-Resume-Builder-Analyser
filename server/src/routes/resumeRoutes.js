import { Router } from 'express';
import {
  handleCreateResume,
  handleDeleteResume,
  handleExportSavedResumePdf,
  handleGetResume,
  handleListResumes,
  handlePreviewPdf,
  handleUpdateResume,
  handleUpdateResumeTemplate,
} from '../controllers/resumeController.js';

const router = Router();

router.get('/', handleListResumes);
router.post('/', handleCreateResume);
router.post('/preview-pdf', handlePreviewPdf);
router.get('/:id', handleGetResume);
router.put('/:id', handleUpdateResume);
router.patch('/:id/template', handleUpdateResumeTemplate);
router.delete('/:id', handleDeleteResume);
router.get('/:id/pdf', handleExportSavedResumePdf);

export default router;
