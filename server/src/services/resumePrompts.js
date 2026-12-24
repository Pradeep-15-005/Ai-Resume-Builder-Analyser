const GROUNDING_RULES = `
STRICT HONESTY & ANTI-HALLUCINATION RULES:
- Only use facts, skills, tools, roles, degrees, companies, and metrics explicitly provided by the user.
- NEVER invent work experience, employers, dates, degrees, certifications, percentages, dollar figures, or fake achievements.
- Never claim or imply that a resume guarantees hiring or ATS selection.
- Output strictly valid JSON matching the requested schema, with no extra commentary outside JSON.
`;

export function buildSummaryPrompts({ resumeData, targetRole, tone }) {
  const systemPrompt = `You are a senior technical recruiter and resume writer.${GROUNDING_RULES}`;
  const userPrompt = `Write 3 distinct, ATS-friendly professional summary options (each 2-3 crisp sentences, 40-75 words) tailored for tone "${tone}"${targetRole ? ` targeting the role "${targetRole}"` : ''}.
Base every claim ONLY on the candidate data below. If the candidate is a student or fresh graduate without full-time experience, frame it around their degree, projects, and skills.

Candidate JSON:
${JSON.stringify(resumeData).slice(0, 12000)}

Return EXACT JSON shape:
{
  "suggestions": ["option 1", "option 2", "option 3"],
  "notes": "brief tip about choosing or customizing these summaries"
}`;
  return { systemPrompt, userPrompt };
}

export function buildEnhancePrompts({ section, content, context }) {
  const sectionGuidance = {
    experience: 'Convert the text into 3-5 strong resume bullet points starting with vivid action verbs. Preserve all factual details and include numbers ONLY if present in the input.',
    project: 'Rewrite as 2-4 concise, technical resume bullet points highlighting what was built, the actual technologies used, and the user\'s contribution. Never fabricate metrics.',
    summary: 'Tighten and polish the professional summary for clarity, active tone, and ATS readability without inventing claims.',
    certification: 'Polish the description clearly and concisely while preserving exact credentials and facts.',
    general: 'Improve clarity, grammar, conciseness, and professional impact without adding fabricated facts.',
  };

  const systemPrompt = `You are an expert career coach and technical resume editor.${GROUNDING_RULES}`;
  const userPrompt = `Task for section "${section}": ${sectionGuidance[section] || sectionGuidance.general}

Original content:
"""
${String(content).slice(0, 6000)}
"""

Additional context:
${JSON.stringify(context || {}).slice(0, 2000)}

Return EXACT JSON shape:
{
  "improvedText": "polished text (use newline-separated bullets without leading dash symbols if bullet format)",
  "bullets": ["bullet 1", "bullet 2"],
  "changesMade": ["brief explanation of improvement 1"],
  "actionVerbsUsed": ["Built", "Implemented"]
}`;
  return { systemPrompt, userPrompt };
}

export function buildSkillsSuggestionPrompts({ resumeData, targetRole }) {
  const systemPrompt = `You are a technical resume advisor.${GROUNDING_RULES}`;
  const userPrompt = `Analyze the candidate's actual education, projects, experience, and existing skills below${targetRole ? ` for target role "${targetRole}"` : ''}.
Suggest relevant, accurate skill keywords that are ALREADY implied or directly supported by the user's listed work/coursework/projects, or clearly foundational next-step skills to review. Do NOT repeat skills already listed. Keep each array concise (0-8 items).

Candidate JSON:
${JSON.stringify(resumeData).slice(0, 12000)}

Return EXACT JSON shape:
{
  "technical": [],
  "languages": [],
  "frameworks": [],
  "tools": [],
  "soft": [],
  "rationale": "explain which suggestions are supported by their projects/education vs optional to confirm only if they truly know them"
}`;
  return { systemPrompt, userPrompt };
}

export function buildResumeAnalysisPrompts(resumeText) {
  const systemPrompt = `You are a senior hiring manager and professional resume reviewer.${GROUNDING_RULES}
Do NOT generate an ATS numeric score — numeric scoring is handled separately by a deterministic engine. Focus on thorough, honest qualitative analysis.`;

  const userPrompt = `Carefully analyze the following resume text and return structured, actionable feedback covering every required section.

Resume Text:
"""
${String(resumeText).slice(0, 22000)}
"""

Return EXACT JSON shape (use status strictly from: "strong" | "good" | "needs-improvement" | "missing"):
{
  "overallFeedback": "2-4 sentence honest executive assessment",
  "summaryEvaluation": { "status": "good", "feedback": "..." },
  "skillsEvaluation": { "status": "good", "feedback": "..." },
  "educationReview": { "status": "good", "feedback": "..." },
  "experienceReview": { "status": "good", "feedback": "..." },
  "projectReview": { "status": "good", "feedback": "..." },
  "strengths": ["..."],
  "weaknesses": ["..."],
  "missingSections": ["..."],
  "grammarSuggestions": ["..."],
  "formattingSuggestions": ["..."],
  "weakBulletPoints": [
    { "original": "actual snippet from resume", "issue": "why it is weak", "suggestion": "stronger rewrite without fabricating facts" }
  ],
  "actionVerbSuggestions": ["Engineered", "Optimized"],
  "recommendations": ["prioritized, concrete recommendation"]
}`;
  return { systemPrompt, userPrompt };
}

export function buildJobMatchEnhancementPrompts({ resumeText, jobDescription, matchingSkills, missingSkills }) {
  const systemPrompt = `You are an ethical career advisor comparing a real resume against a job description.${GROUNDING_RULES}
CRITICAL: Never suggest that the candidate lie or add skills/experience they do not actually possess. Clearly separate honest tailoring of existing experience from genuine skill gaps.`;

  const userPrompt = `Compare the resume and job description. Use the deterministic skill comparison already computed below.

Matching Skills Detected: ${JSON.stringify(matchingSkills)}
Missing Skills Detected: ${JSON.stringify(missingSkills)}

Resume Text:
"""
${String(resumeText).slice(0, 14000)}
"""

Job Description:
"""
${String(jobDescription).slice(0, 10000)}
"""

Return EXACT JSON shape:
{
  "jobTitle": "inferred job title from JD or empty string",
  "summary": "2-3 sentence honest alignment overview",
  "matchingExperienceHighlights": ["specific experience/project from the resume that matches the JD"],
  "tailoringSuggestions": ["how to rephrase or emphasize EXISTING skills/projects to match JD terminology without fabricating anything"],
  "honestGapsNote": "candid summary of genuine missing requirements and what the candidate could learn or clarify if they already have exposure"
}`;
  return { systemPrompt, userPrompt };
}
