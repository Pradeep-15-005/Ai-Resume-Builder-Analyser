import {
  createResume,
  deleteResume,
  getResumeById,
  listResumes,
  updateResume,
  updateResumeTemplate,
} from '../database/resumeRepository.js';
import { generateResumePdfBuffer } from '../services/pdfGenerator.js';
import { sanitizeFilename } from '../utils/textUtils.js';
import { formatZodError, resumePayloadSchema, templateUpdateSchema } from '../utils/validation.js';

export function handleListResumes(_req, res) {
  const items = listResumes();
  return res.json({ resumes: items });
}

export function handleGetResume(req, res) {
  const resume = getResumeById(req.params.id);
  if (!resume) {
    return res.status(404).json({ error: 'Resume not found.', code: 'NOT_FOUND' });
  }
  return res.json({ resume });
}

export function handleCreateResume(req, res) {
  const parsed = resumePayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), code: 'VALIDATION_ERROR' });
  }
  const resume = createResume(parsed.data);
  return res.status(201).json({ resume });
}

export function handleUpdateResume(req, res) {
  const parsed = resumePayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), code: 'VALIDATION_ERROR' });
  }
  const resume = updateResume(req.params.id, parsed.data);
  if (!resume) {
    return res.status(404).json({ error: 'Resume not found.', code: 'NOT_FOUND' });
  }
  return res.json({ resume });
}

export function handleUpdateResumeTemplate(req, res) {
  const parsed = templateUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), code: 'VALIDATION_ERROR' });
  }
  const resume = updateResumeTemplate(req.params.id, parsed.data.template);
  if (!resume) {
    return res.status(404).json({ error: 'Resume not found.', code: 'NOT_FOUND' });
  }
  return res.json({ resume });
}

export function handleDeleteResume(req, res) {
  const deleted = deleteResume(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Resume not found.', code: 'NOT_FOUND' });
  }
  return res.json({ deleted: true, id: req.params.id });
}

export async function handleExportSavedResumePdf(req, res, next) {
  try {
    const resume = getResumeById(req.params.id);
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found.', code: 'NOT_FOUND' });
    }
    const templateOverride = req.query.template;
    const renderData =
      typeof templateOverride === 'string' &&
      ['modern-professional', 'minimal-ats', 'software-developer', 'fresh-graduate'].includes(templateOverride)
        ? { ...resume, template: templateOverride }
        : resume;

    const pdfBuffer = await generateResumePdfBuffer(renderData);
    const filename = `${sanitizeFilename(resume.personalInfo?.fullName || resume.title, 'resume')}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(pdfBuffer.length));
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
}

export async function handlePreviewPdf(req, res, next) {
  try {
    const parsed = resumePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error), code: 'VALIDATION_ERROR' });
    }
    const pdfBuffer = await generateResumePdfBuffer(parsed.data);
    const filename = `${sanitizeFilename(parsed.data.personalInfo?.fullName || parsed.data.title, 'resume')}.pdf`;
    const inline = req.query.inline === 'true';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename="${filename}"`);
    res.setHeader('Content-Length', String(pdfBuffer.length));
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
}
