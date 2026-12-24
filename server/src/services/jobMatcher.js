import { containsTerm } from '../utils/textUtils.js';
import { KNOWN_SKILLS } from './atsScorer.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'you', 'will', 'your',
  'have', 'has', 'our', 'about', 'into', 'who', 'what', 'when', 'where', 'how',
  'all', 'any', 'but', 'not', 'can', 'may', 'more', 'most', 'such', 'their', 'them',
  'they', 'been', 'being', 'also', 'work', 'working', 'role', 'team', 'years', 'year',
  'experience', 'skills', 'ability', 'strong', 'good', 'great', 'knowledge', 'required',
  'preferred', 'plus', 'using', 'used', 'including', 'within', 'across', 'through',
  'must', 'should', 'would', 'could', 'like', 'help', 'build', 'building', 'develop',
  'developing', 'company', 'job', 'position', 'candidate', 'looking', 'seeking',
  'opportunity', 'responsibilities', 'requirements', 'qualifications', 'degree',
  'bachelor', 'master', 'computer', 'science', 'related', 'field', 'excellent',
  'understanding', 'familiarity', 'hands', 'fast', 'paced', 'environment',
]);

function extractImportantKeywords(jobDescription) {
  const jdLower = jobDescription.toLowerCase();
  const jdSkills = KNOWN_SKILLS.filter((skill) => containsTerm(jdLower, skill));

  // Extract additional high-frequency meaningful terms from JD
  const tokens = jdLower
    .replace(/[^a-z0-9+#./\-\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[-./]+|[-./]+$/g, ''))
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  const freq = new Map();
  for (const t of tokens) {
    freq.set(t, (freq.get(t) || 0) + 1);
  }

  const extraTerms = [...freq.entries()]
    .filter(([term, count]) => count >= 2 && !jdSkills.includes(term))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([term]) => term);

  return { jdSkills, extraTerms };
}

function inferJobTitle(jobDescription) {
  const lines = String(jobDescription || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const first = lines[0] || '';
  if (first.length > 0 && first.length <= 80 && !first.endsWith('.')) {
    return first.replace(/^(job title|position|role)\s*:\s*/i, '').trim();
  }
  const match = jobDescription.match(/\b(?:hiring|seeking|looking for)\s+(?:a|an)\s+([A-Z][A-Za-z0-9/+\-\s]{3,45}?)(?:\s+to\b|\s+with\b|,|\.)/);
  return match ? match[1].trim() : 'Target Role';
}

export function computeDeterministicJobMatch(resumeText, jobDescription) {
  const resumeLower = String(resumeText || '').toLowerCase();
  const jdText = String(jobDescription || '').trim();
  const { jdSkills, extraTerms } = extractImportantKeywords(jdText);

  const matchingSkills = jdSkills.filter((s) => containsTerm(resumeLower, s));
  const missingSkills = jdSkills.filter((s) => !containsTerm(resumeLower, s));

  const matchingKeywords = extraTerms.filter((k) => containsTerm(resumeLower, k));
  const missingKeywords = extraTerms.filter((k) => !containsTerm(resumeLower, k));

  // Weighted match percentage: 75% skill overlap + 25% keyword overlap (or 100% available set)
  let matchPercentage = 0;
  if (jdSkills.length > 0 && extraTerms.length > 0) {
    const skillRatio = matchingSkills.length / jdSkills.length;
    const kwRatio = matchingKeywords.length / extraTerms.length;
    matchPercentage = Math.round((skillRatio * 0.75 + kwRatio * 0.25) * 100);
  } else if (jdSkills.length > 0) {
    matchPercentage = Math.round((matchingSkills.length / jdSkills.length) * 100);
  } else if (extraTerms.length > 0) {
    matchPercentage = Math.round((matchingKeywords.length / extraTerms.length) * 100);
  }

  // Extract lines from resume that overlap strongly with JD skills/keywords
  const resumeLines = String(resumeText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 25 && l.length <= 240);

  const allJdTerms = [...new Set([...jdSkills, ...extraTerms])];
  const relevantExperience = resumeLines
    .map((line) => {
      const lower = line.toLowerCase();
      const hits = allJdTerms.filter((t) => containsTerm(lower, t)).length;
      return { line, hits };
    })
    .filter((x) => x.hits >= 2)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 6)
    .map((x) => x.line);

  return {
    jobTitle: inferJobTitle(jdText),
    matchPercentage: Math.max(0, Math.min(100, matchPercentage)),
    matchingSkills,
    missingSkills,
    matchingKeywords,
    missingKeywords,
    relevantExperience,
    totalSkillsInJd: jdSkills.length,
    totalKeywordsInJd: extraTerms.length,
    methodology:
      'Estimated match percentage is calculated deterministically by comparing recognized skills (75% weight) and recurring domain keywords (25% weight) extracted from the job description against your resume text.',
    disclaimer:
      'This is an estimated textual alignment score, not a hiring prediction. Never add missing skills to your resume unless you genuinely possess them.',
  };
}
