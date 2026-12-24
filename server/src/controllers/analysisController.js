import {
  deleteAnalysisRecord,
  getResumeById,
  listAnalysisHistory,
  saveAnalysisRecord,
} from '../database/resumeRepository.js';
import { generateStructuredJson } from '../services/aiService.js';
import { calculateAtsScore } from '../services/atsScorer.js';
import { extractTextFromUpload, safeRemoveFile } from '../services/documentParser.js';
import { buildResumeAnalysisPrompts } from '../services/resumePrompts.js';
import { cleanText, resumeObjectToPlainText } from '../utils/textUtils.js';
import { aiAnalysisOutputSchema } from '../utils/validation.js';

export async function handleUploadAndExtract(req, res, next) {
  const filePath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a PDF or DOCX resume file.', code: 'NO_FILE' });
    }
    const extracted = await extractTextFromUpload(filePath, req.file.originalname, req.file.mimetype);
    return res.json({
      fileName: req.file.originalname,
      fileType: extracted.fileType,
      fileSize: req.file.size,
      pageCount: extracted.pageCount,
      text: extracted.text,
      characterCount: extracted.text.length,
    });
  } catch (err) {
    return next(err);
  } finally {
    await safeRemoveFile(filePath);
  }
}

export async function handleAnalyzeResume(req, res, next) {
  try {
    let resumeText = cleanText(req.body?.resumeText || '');
    let resumeId = req.body?.resumeId || null;
    let sourceName = cleanText(req.body?.sourceName || '', 150) || 'Uploaded Resume';

    if (resumeId && !resumeText) {
      const saved = getResumeById(resumeId);
      if (!saved) {
        return res.status(404).json({ error: 'Selected resume was not found.', code: 'NOT_FOUND' });
      }
      resumeText = resumeObjectToPlainText(saved);
      sourceName = saved.title;
    } else if (resumeId) {
      const saved = getResumeById(resumeId);
      if (!saved) resumeId = null;
    }

    if (resumeText.length < 40) {
      return res.status(400).json({
        error: 'Resume text is too short to analyze. Please upload a valid resume or provide at least 40 characters of content.',
        code: 'VALIDATION_ERROR',
      });
    }

    // Always compute the deterministic ATS score
    const atsResult = calculateAtsScore(resumeText);

    // Call configured AI provider for qualitative review (no fabricated fallback!)
    const prompts = buildResumeAnalysisPrompts(resumeText);
    const aiFeedback = await generateStructuredJson({ ...prompts, schema: aiAnalysisOutputSchema });

    const combinedResult = {
      aiAnalysis: aiFeedback,
      ats: atsResult,
      disclaimer:
        'AI feedback is generated automatically to help improve clarity and structure. It does not guarantee interviews, hiring, or ATS selection.',
    };

    const record = saveAnalysisRecord({
      resumeId,
      sourceName,
      analysisType: 'full-analysis',
      atsScore: atsResult.overallScore,
      extractedTextLength: resumeText.length,
      result: combinedResult,
    });

    return res.json({
      recordId: record.id,
      sourceName,
      createdAt: record.createdAt,
      ...combinedResult,
    });
  } catch (err) {
    return next(err);
  }
}

export function handleAtsScore(req, res, next) {
  try {
    let resumeText = cleanText(req.body?.resumeText || '');
    let resumeId = req.body?.resumeId || null;
    let sourceName = cleanText(req.body?.sourceName || '', 150) || 'Resume ATS Check';
    const jobDescription = cleanText(req.body?.jobDescription || '', 15000);
    const saveHistory = req.body?.saveHistory !== false;

    if (resumeId && !resumeText) {
      const saved = getResumeById(resumeId);
      if (!saved) {
        return res.status(404).json({ error: 'Selected resume was not found.', code: 'NOT_FOUND' });
      }
      resumeText = resumeObjectToPlainText(saved);
      sourceName = saved.title;
    } else if (resumeId) {
      const saved = getResumeById(resumeId);
      if (!saved) resumeId = null;
    }

    if (resumeText.length < 30) {
      return res.status(400).json({
        error: 'Please provide at least 30 characters of resume text or select a saved resume.',
        code: 'VALIDATION_ERROR',
      });
    }

    const ats = calculateAtsScore(resumeText, { jobDescription });

    let record = null;
    if (saveHistory) {
      record = saveAnalysisRecord({
        resumeId,
        sourceName,
        analysisType: 'ats-check',
        atsScore: ats.overallScore,
        extractedTextLength: resumeText.length,
        result: { ats },
      });
    }

    return res.json({
      recordId: record?.id || null,
      sourceName,
      createdAt: record?.createdAt || new Date().toISOString(),
      ats,
    });
  } catch (err) {
    return next(err);
  }
}

export function handleListAnalysisHistory(req, res) {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '30', 10) || 30));
  return res.json({ history: listAnalysisHistory(limit) });
}

export function handleDeleteAnalysis(req, res) {
  const deleted = deleteAnalysisRecord(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Analysis record not found.', code: 'NOT_FOUND' });
  }
  return res.json({ deleted: true, id: req.params.id });
}
