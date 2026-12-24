import {
  deleteJobMatchRecord,
  getResumeById,
  listJobMatchHistory,
  saveJobMatchRecord,
} from '../database/resumeRepository.js';
import { AiServiceError, generateStructuredJson } from '../services/aiService.js';
import { computeDeterministicJobMatch } from '../services/jobMatcher.js';
import { buildJobMatchEnhancementPrompts } from '../services/resumePrompts.js';
import { cleanText, resumeObjectToPlainText } from '../utils/textUtils.js';
import { aiJobMatchEnhancementSchema } from '../utils/validation.js';

export async function handleJobMatch(req, res, next) {
  try {
    let resumeText = cleanText(req.body?.resumeText || '');
    let resumeId = req.body?.resumeId || null;
    let resumeLabel = cleanText(req.body?.resumeLabel || '', 150) || 'Uploaded Resume';
    const jobDescription = cleanText(req.body?.jobDescription || '', 20000);
    const includeAi = req.body?.includeAi !== false;

    if (resumeId && !resumeText) {
      const saved = getResumeById(resumeId);
      if (!saved) {
        return res.status(404).json({ error: 'Selected resume was not found.', code: 'NOT_FOUND' });
      }
      resumeText = resumeObjectToPlainText(saved);
      resumeLabel = saved.title;
    } else if (resumeId) {
      const saved = getResumeById(resumeId);
      if (!saved) resumeId = null;
    }

    if (resumeText.length < 30) {
      return res.status(400).json({
        error: 'Please select a saved resume or upload/paste resume text (at least 30 characters).',
        code: 'VALIDATION_ERROR',
      });
    }
    if (jobDescription.length < 40) {
      return res.status(400).json({
        error: 'Please paste a job description (at least 40 characters).',
        code: 'VALIDATION_ERROR',
      });
    }

    // 1. Always run transparent deterministic comparison
    const deterministic = computeDeterministicJobMatch(resumeText, jobDescription);

    // 2. Optionally add AI tailoring advice (never fake it if AI fails/is unconfigured!)
    let aiInsights = null;
    let aiWarning = null;

    if (includeAi) {
      try {
        const prompts = buildJobMatchEnhancementPrompts({
          resumeText,
          jobDescription,
          matchingSkills: deterministic.matchingSkills,
          missingSkills: deterministic.missingSkills,
        });
        aiInsights = await generateStructuredJson({ ...prompts, schema: aiJobMatchEnhancementSchema });
      } catch (err) {
        if (err instanceof AiServiceError) {
          aiWarning = {
            code: err.code,
            message: err.message,
          };
        } else {
          throw err;
        }
      }
    }

    const jobTitle = aiInsights?.jobTitle || deterministic.jobTitle;
    const resultPayload = {
      ...deterministic,
      jobTitle,
      aiInsights,
      aiWarning,
    };

    const record = saveJobMatchRecord({
      resumeId,
      resumeLabel,
      jobTitle,
      matchScore: deterministic.matchPercentage,
      result: resultPayload,
    });

    return res.json({
      recordId: record.id,
      resumeLabel,
      createdAt: record.createdAt,
      ...resultPayload,
    });
  } catch (err) {
    return next(err);
  }
}

export function handleListJobMatches(req, res) {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '30', 10) || 30));
  return res.json({ history: listJobMatchHistory(limit) });
}

export function handleDeleteJobMatch(req, res) {
  const deleted = deleteJobMatchRecord(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Job match record not found.', code: 'NOT_FOUND' });
  }
  return res.json({ deleted: true, id: req.params.id });
}
