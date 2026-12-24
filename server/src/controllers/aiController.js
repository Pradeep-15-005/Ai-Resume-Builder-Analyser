import { generateStructuredJson } from '../services/aiService.js';
import {
  buildEnhancePrompts,
  buildSkillsSuggestionPrompts,
  buildSummaryPrompts,
} from '../services/resumePrompts.js';
import {
  aiEnhanceOutputSchema,
  aiEnhanceRequestSchema,
  aiSkillsOutputSchema,
  aiSkillsRequestSchema,
  aiSummaryOutputSchema,
  aiSummaryRequestSchema,
  formatZodError,
} from '../utils/validation.js';

export async function handleGenerateSummary(req, res, next) {
  try {
    const parsed = aiSummaryRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error), code: 'VALIDATION_ERROR' });
    }
    const prompts = buildSummaryPrompts(parsed.data);
    const data = await generateStructuredJson({ ...prompts, schema: aiSummaryOutputSchema });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
}

export async function handleEnhanceContent(req, res, next) {
  try {
    const parsed = aiEnhanceRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error), code: 'VALIDATION_ERROR' });
    }
    const prompts = buildEnhancePrompts(parsed.data);
    const data = await generateStructuredJson({ ...prompts, schema: aiEnhanceOutputSchema });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
}

export async function handleSuggestSkills(req, res, next) {
  try {
    const parsed = aiSkillsRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error), code: 'VALIDATION_ERROR' });
    }
    const prompts = buildSkillsSuggestionPrompts(parsed.data);
    const data = await generateStructuredJson({ ...prompts, schema: aiSkillsOutputSchema });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
}
