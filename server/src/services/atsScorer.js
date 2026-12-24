import { containsTerm, countWords } from '../utils/textUtils.js';

export const ACTION_VERBS = [
  'achieved', 'architected', 'automated', 'built', 'collaborated', 'configured',
  'created', 'delivered', 'deployed', 'designed', 'developed', 'documented',
  'engineered', 'enhanced', 'established', 'evaluated', 'executed', 'expanded',
  'implemented', 'improved', 'integrated', 'launched', 'led', 'maintained',
  'managed', 'migrated', 'modeled', 'monitored', 'optimized', 'orchestrated',
  'organized', 'performed', 'planned', 'presented', 'processed', 'produced',
  'reduced', 'refactored', 'resolved', 'revamped', 'scaled', 'secured',
  'simplified', 'solved', 'streamlined', 'supported', 'tested', 'trained',
  'transformed', 'troubleshot', 'upgraded', 'validated', 'wrote',
];

export const KNOWN_SKILLS = [
  // Languages
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'golang', 'rust',
  'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'sql', 'bash', 'shell', 'html', 'css',
  'dart', 'matlab', 'c',
  // Frontend & Mobile
  'react', 'react.js', 'next.js', 'vue', 'vue.js', 'angular', 'svelte', 'redux',
  'tailwind', 'tailwind css', 'bootstrap', 'sass', 'material ui', 'webpack', 'vite',
  'flutter', 'react native', 'android', 'ios', 'figma', 'ui/ux', 'responsive design',
  'accessibility', 'graphql', 'rest api', 'restful api',
  // Backend
  'node.js', 'express', 'express.js', 'django', 'flask', 'fastapi', 'spring boot',
  'spring', 'asp.net', '.net', 'laravel', 'ruby on rails', 'microservices', 'grpc',
  'websockets', 'jwt', 'oauth',
  // Databases
  'mysql', 'postgresql', 'postgres', 'sqlite', 'mongodb', 'redis', 'oracle',
  'dynamodb', 'firebase', 'supabase', 'prisma', 'elasticsearch', 'sql server',
  // Cloud & DevOps
  'aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'terraform',
  'jenkins', 'github actions', 'ci/cd', 'linux', 'nginx', 'apache', 'vercel', 'netlify',
  'git', 'github', 'gitlab', 'bitbucket',
  // Data / AI / ML
  'machine learning', 'deep learning', 'nlp', 'natural language processing',
  'computer vision', 'tensorflow', 'pytorch', 'scikit-learn', 'pandas', 'numpy',
  'matplotlib', 'data analysis', 'data visualization', 'power bi', 'tableau',
  'excel', 'llm', 'generative ai', 'langchain', 'openai', 'gemini', 'etl', 'spark',
  'hadoop', 'statistics',
  // Testing & Process
  'jest', 'mocha', 'cypress', 'playwright', 'selenium', 'pytest', 'junit',
  'unit testing', 'integration testing', 'agile', 'scrum', 'jira', 'postman',
  'swagger', 'openapi', 'tdd', 'devops', 'security',
  // CS fundamentals & general tech
  'data structures', 'algorithms', 'oop', 'object-oriented programming', 'dbms',
  'operating systems', 'computer networks', 'system design', 'cloud computing',
  'full stack', 'full-stack', 'backend', 'frontend', 'api development',
  // Soft skills
  'communication', 'teamwork', 'leadership', 'problem solving', 'problem-solving',
  'collaboration', 'time management', 'adaptability', 'critical thinking',
  'project management', 'analytical skills', 'mentoring', 'presentation',
];

const WEAK_PHRASES = [
  'responsible for', 'worked on', 'helped with', 'tasked with', 'duties included',
  'assisted in', 'involved in', 'participated in',
];

const SECTION_PATTERNS = {
  summary: /\b(summary|objective|profile|about me|professional summary|career objective)\b/i,
  education: /\b(education|academic|university|college|b\.?tech|b\.?e\.?|b\.?s\.?|m\.?tech|m\.?s\.?|bachelor|master|cgpa|gpa|degree)\b/i,
  experience: /\b(experience|employment|work history|internship|internships|career history|professional experience)\b/i,
  projects: /\b(projects|personal projects|academic projects|key projects|portfolio projects)\b/i,
  skills: /\b(skills|technical skills|technologies|core competencies|tech stack|tools & technologies)\b/i,
  certifications: /\b(certifications|certificates|licenses|achievements|awards|honors|publications|activities)\b/i,
};

/**
 * Transparent, deterministic ATS Compatibility Scoring Engine (0–100).
 * Every single point is derived from measurable checks on the resume text.
 *
 * Weights (Total = 100):
 *  1. Contact Information      (15 pts)
 *  2. Section Completeness     (20 pts)
 *  3. Relevant Skills          (15 pts)
 *  4. Keyword & Role Signals   (10 pts)
 *  5. Bullet Point Quality     (15 pts)
 *  6. Readability & Length     (10 pts)
 *  7. Formatting Compatibility (10 pts)
 *  8. Education & Experience   (5 pts)
 */
export function calculateAtsScore(resumeText, { jobDescription = '' } = {}) {
  const text = String(resumeText || '').trim();
  const lower = text.toLowerCase();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const wordCount = countWords(text);

  const categories = [];
  const strengths = [];
  const improvements = [];

  // 1. Contact Information (15 pts)
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
  const hasPhone = /(\+?\d[\d\s\-().]{7,}\d)/.test(text);
  const hasLinkedIn = /linkedin\.com\/in\/|linkedin/i.test(text);
  const hasGithubOrPortfolio = /github\.com|gitlab\.com|portfolio|behance|dribbble|https?:\/\/[a-z0-9-]+\.[a-z]{2,}/i.test(text);
  const hasLocation = /\b([A-Z][a-z]+,\s*[A-Z]{2}|india|usa|united states|uk|canada|bengaluru|bangalore|mumbai|delhi|hyderabad|chennai|pune|london|new york|san francisco|remote)\b/i.test(text);

  let contactScore = 0;
  const contactDetails = [];
  if (hasEmail) { contactScore += 5; contactDetails.push('Email address found (+5)'); }
  else { contactDetails.push('Missing email address (0/5)'); improvements.push('Add a professional email address at the top of your resume.'); }

  if (hasPhone) { contactScore += 4; contactDetails.push('Phone number found (+4)'); }
  else { contactDetails.push('Missing phone number (0/4)'); improvements.push('Include an active phone number for recruiter outreach.'); }

  if (hasLinkedIn) { contactScore += 3; contactDetails.push('LinkedIn profile reference found (+3)'); }
  else { contactDetails.push('No LinkedIn profile detected (0/3)'); improvements.push('Add your LinkedIn profile URL to strengthen credibility.'); }

  if (hasGithubOrPortfolio || hasLocation) { contactScore += 3; contactDetails.push('Portfolio/GitHub or location found (+3)'); }
  else { contactDetails.push('Missing GitHub, portfolio URL, or location (0/3)'); improvements.push('Add your city/country and GitHub or portfolio link if relevant.'); }

  if (contactScore >= 12) strengths.push('Complete, ATS-parseable contact header with key channels.');
  categories.push({
    key: 'contact',
    label: 'Contact Information',
    score: contactScore,
    maxScore: 15,
    percentage: Math.round((contactScore / 15) * 100),
    details: contactDetails,
    tip: contactScore < 15 ? 'Ensure email, phone, location, LinkedIn, and GitHub/portfolio appear as plain text in the header.' : 'Great — all key contact signals are readable.',
  });

  // 2. Section Completeness (20 pts)
  const sectionChecks = [
    { key: 'summary', label: 'Summary / Objective', pts: 3 },
    { key: 'education', label: 'Education', pts: 4 },
    { key: 'experience', label: 'Experience', pts: 4 },
    { key: 'projects', label: 'Projects', pts: 3 },
    { key: 'skills', label: 'Skills', pts: 4 },
    { key: 'certifications', label: 'Certifications / Achievements', pts: 2 },
  ];

  let sectionScore = 0;
  const sectionDetails = [];
  const detectedSections = [];
  const missingSections = [];
  for (const s of sectionChecks) {
    const found = SECTION_PATTERNS[s.key].test(text);
    if (found) {
      sectionScore += s.pts;
      detectedSections.push(s.label);
      sectionDetails.push(`${s.label} section detected (+${s.pts})`);
    } else {
      missingSections.push(s.label);
      sectionDetails.push(`${s.label} section not detected (0/${s.pts})`);
    }
  }
  if (sectionScore >= 16) strengths.push('All core resume sections use clear, standard headings.');
  if (missingSections.length > 0) {
    improvements.push(`Add or clearly label missing section heading(s): ${missingSections.join(', ')}.`);
  }
  categories.push({
    key: 'sections',
    label: 'Section Completeness',
    score: sectionScore,
    maxScore: 20,
    percentage: Math.round((sectionScore / 20) * 100),
    details: sectionDetails,
    tip: missingSections.length ? `Consider adding standard headings for: ${missingSections.join(', ')}.` : 'Standard section headings help ATS parsers classify your information accurately.',
  });

  // 3. Relevant Skills (15 pts)
  const matchedSkills = KNOWN_SKILLS.filter((skill) => containsTerm(lower, skill));
  const uniqueSkillsCount = matchedSkills.length;
  let skillsScore = 0;
  if (uniqueSkillsCount >= 12) skillsScore = 15;
  else if (uniqueSkillsCount >= 9) skillsScore = 12;
  else if (uniqueSkillsCount >= 6) skillsScore = 9;
  else if (uniqueSkillsCount >= 3) skillsScore = 6;
  else if (uniqueSkillsCount >= 1) skillsScore = 3;

  const skillsDetails = [
    `${uniqueSkillsCount} recognized technical/soft skill keyword(s) detected`,
    uniqueSkillsCount ? `Sample matched: ${matchedSkills.slice(0, 10).join(', ')}` : 'No standard skill keywords recognized yet',
  ];
  if (skillsScore >= 12) strengths.push(`Strong skills coverage (${uniqueSkillsCount} recognized keywords).`);
  else improvements.push('List relevant tools, languages, frameworks, and methodologies you actually know in a dedicated Skills section.');
  categories.push({
    key: 'skills',
    label: 'Relevant Skills',
    score: skillsScore,
    maxScore: 15,
    percentage: Math.round((skillsScore / 15) * 100),
    details: skillsDetails,
    tip: 'Group skills clearly (Languages, Frameworks, Tools, Soft Skills) using standard industry names.',
  });

  // 4. Keyword & Role Signals (10 pts)
  let keywordScore = 0;
  const keywordDetails = [];
  if (jobDescription && jobDescription.trim().length >= 30) {
    const jdLower = jobDescription.toLowerCase();
    const jdSkills = KNOWN_SKILLS.filter((k) => containsTerm(jdLower, k));
    const matchedJdSkills = jdSkills.filter((k) => containsTerm(lower, k));
    const ratio = jdSkills.length > 0 ? matchedJdSkills.length / jdSkills.length : 0;
    keywordScore = Math.round(ratio * 10);
    keywordDetails.push(`Compared against provided job description: ${matchedJdSkills.length}/${jdSkills.length || 0} recognized JD skill keywords present`);
    if (jdSkills.length === 0) {
      keywordScore = Math.min(10, uniqueSkillsCount >= 6 ? 7 : 4);
      keywordDetails.push('Job description contained few recognized technical keywords; scored using general keyword density.');
    }
  } else {
    const domainTerms = [
      'api', 'database', 'application', 'software', 'system', 'web', 'data',
      'cloud', 'model', 'testing', 'performance', 'architecture', 'deployment',
      'analytics', 'design', 'development', 'engineering', 'automation', 'security',
      'research', 'algorithm', 'user', 'interface', 'server', 'client',
    ];
    const matchedDomain = domainTerms.filter((t) => containsTerm(lower, t));
    keywordScore = Math.min(10, Math.round((matchedDomain.length / 8) * 10));
    keywordDetails.push(`${matchedDomain.length} general role/domain keyword(s) detected`);
    keywordDetails.push('Paste a target job description in the Job Matcher for role-specific keyword scoring.');
  }
  if (keywordScore >= 7) strengths.push('Good alignment with recognizable industry and role keywords.');
  else improvements.push('Mirror exact terminology from your target role where it honestly matches your work.');
  categories.push({
    key: 'keywords',
    label: 'Relevant Keywords',
    score: keywordScore,
    maxScore: 10,
    percentage: Math.round((keywordScore / 10) * 100),
    details: keywordDetails,
    tip: 'Use exact, widely recognized names (e.g., "JavaScript" alongside "JS", "PostgreSQL" instead of slang).',
  });

  // 5. Bullet Point Quality (15 pts)
  const bulletLines = lines.filter((l) => /^[-•*▪◦‣]\s+/.test(l) || /^\d+\.\s+/.test(l));
  const actionVerbMatches = ACTION_VERBS.filter((verb) => containsTerm(lower, verb));
  const quantifiedMatches = text.match(/\b\d+(?:\.\d+)?%|\$\d+[\d,.]*|\b\d+\+\s*(?:users|clients|projects|apis|endpoints|features|hours|days|months|years|students|downloads|stars|tests|records)\b/gi) || [];
  const weakPhrasesFound = WEAK_PHRASES.filter((p) => lower.includes(p));

  let bulletScore = 0;
  const bulletDetails = [];
  if (bulletLines.length >= 4) { bulletScore += 5; bulletDetails.push(`${bulletLines.length} structured bullet points detected (+5)`); }
  else if (bulletLines.length >= 1) { bulletScore += 2; bulletDetails.push(`Only ${bulletLines.length} bullet point(s) detected (+2/5)`); }
  else { bulletDetails.push('No bulleted lines detected (0/5) — consider using bullet points for experience/projects.'); }

  const verbPts = actionVerbMatches.length >= 6 ? 5 : actionVerbMatches.length >= 3 ? 3 : actionVerbMatches.length >= 1 ? 1 : 0;
  bulletScore += verbPts;
  bulletDetails.push(`${actionVerbMatches.length} strong action verb(s) found (+${verbPts}/5)`);

  const metricPts = quantifiedMatches.length >= 2 ? 3 : quantifiedMatches.length === 1 ? 2 : 0;
  bulletScore += metricPts;
  bulletDetails.push(`${quantifiedMatches.length} quantified detail(s) found (+${metricPts}/3)`);

  if (weakPhrasesFound.length === 0) { bulletScore += 2; bulletDetails.push('No passive filler phrases like "responsible for" found (+2)'); }
  else { bulletDetails.push(`Passive phrase(s) found: ${weakPhrasesFound.join(', ')} (0/2)`); improvements.push(`Replace passive phrases (${weakPhrasesFound.join(', ')}) with strong action verbs.`); }

  if (actionVerbMatches.length >= 5) strengths.push(`Uses strong action verbs (${actionVerbMatches.slice(0, 5).join(', ')}).`);
  else improvements.push('Start experience and project bullets with active verbs like Built, Engineered, Implemented, or Tested.');
  if (quantifiedMatches.length === 0) improvements.push('Add real, verifiable metrics where available (e.g., team size, number of endpoints, response time, or test count).');

  categories.push({
    key: 'bullets',
    label: 'Bullet Point Quality',
    score: bulletScore,
    maxScore: 15,
    percentage: Math.round((bulletScore / 15) * 100),
    details: bulletDetails,
    tip: 'Aim for crisp, action-verb-led bullet points describing what you did, which tools you used, and the real outcome.',
  });

  // 6. Readability & Length (10 pts)
  let readabilityScore = 0;
  const readabilityDetails = [];
  if (wordCount >= 220 && wordCount <= 900) {
    readabilityScore += 6;
    readabilityDetails.push(`Optimal word count: ${wordCount} words (+6/6)`);
  } else if ((wordCount >= 120 && wordCount < 220) || (wordCount > 900 && wordCount <= 1250)) {
    readabilityScore += 3;
    readabilityDetails.push(`Acceptable word count: ${wordCount} words (+3/6; ideal 220–900 words for 1–2 pages)`);
  } else {
    readabilityDetails.push(`Word count (${wordCount}) is outside the typical range (0/6; ideal 220–900 words)`);
    improvements.push(wordCount < 120 ? 'Expand your resume with more detail about your projects, coursework, or experience.' : 'Trim repetitive details to keep the resume focused and scannable.');
  }

  const avgLineLength = lines.length ? Math.round(text.length / lines.length) : 0;
  if (avgLineLength > 0 && avgLineLength <= 130) {
    readabilityScore += 4;
    readabilityDetails.push(`Good scannability: average line length is ${avgLineLength} characters (+4/4)`);
  } else if (avgLineLength <= 180) {
    readabilityScore += 2;
    readabilityDetails.push(`Moderate density: average line length is ${avgLineLength} characters (+2/4)`);
  } else {
    readabilityDetails.push('Long text blocks detected (0/4) — break dense paragraphs into short bullets.');
    improvements.push('Break long paragraphs into concise 1–2 line bullet points for easier scanning.');
  }
  if (readabilityScore >= 8) strengths.push(`Well-paced length (${wordCount} words) and scannable formatting.`);
  categories.push({
    key: 'readability',
    label: 'Readability & Length',
    score: readabilityScore,
    maxScore: 10,
    percentage: Math.round((readabilityScore / 10) * 100),
    details: readabilityDetails,
    tip: 'Target 1 page (~300–600 words) for fresh graduates or 1–2 pages (~450–900 words) with experience.',
  });

  // 7. Formatting Compatibility (10 pts)
  let formatScore = 0;
  const formatDetails = [];
  const hasWeirdChars = /[\u25A0-\u25FF\u2600-\u27BF\uE000-\uF8FF]/.test(text);
  const hasConsistentDates = /\b(20\d{2}|19\d{2})\b/.test(text);
  const hasExcessiveCaps = lines.filter((l) => l.length > 40 && l === l.toUpperCase() && /[A-Z]/.test(l)).length > 3;

  if (!hasWeirdChars) { formatScore += 4; formatDetails.push('Clean Unicode text without problematic icon glyphs (+4/4)'); }
  else { formatDetails.push('Special icon/symbol glyphs detected (0/4) — some ATS parsers misread symbols.'); improvements.push('Avoid icon fonts, emojis, or decorative glyphs in resume body text.'); }

  if (hasConsistentDates) { formatScore += 3; formatDetails.push('Standard 4-digit year dates detected (+3/3)'); }
  else { formatDetails.push('No 4-digit years detected for education or roles (0/3)'); improvements.push('Include clear 4-digit years (e.g., 2022 – 2026) for education and experience entries.'); }

  if (!hasExcessiveCaps) { formatScore += 3; formatDetails.push('Balanced capitalization across sections (+3/3)'); }
  else { formatDetails.push('Excessive all-caps body lines detected (0/3)'); improvements.push('Reserve ALL CAPS only for short section headers, not full sentences.'); }

  if (formatScore >= 9) strengths.push('Clean, machine-readable formatting compatible with standard text extraction.');
  categories.push({
    key: 'formatting',
    label: 'Formatting Compatibility',
    score: formatScore,
    maxScore: 10,
    percentage: Math.round((formatScore / 10) * 100),
    details: formatDetails,
    tip: 'Use simple single-column layouts, standard fonts, plain text links, and consistent date formats.',
  });

  // 8. Education & Experience Presence (5 pts)
  let eduExpScore = 0;
  const eduExpDetails = [];
  const hasEduSignals = /\b(b\.?tech|b\.?e\.?|b\.?sc|b\.?s\.?|m\.?tech|m\.?sc|m\.?s\.?|mba|bca|mca|bachelor|master|university|college|institute|diploma|cgpa|gpa)\b/i.test(text);
  const hasExpOrProjSignals = SECTION_PATTERNS.experience.test(text) || SECTION_PATTERNS.projects.test(text);
  if (hasEduSignals) { eduExpScore += 3; eduExpDetails.push('Education credential or institution signal detected (+3/3)'); }
  else { eduExpDetails.push('No clear degree/university keyword detected (0/3)'); }
  if (hasExpOrProjSignals) { eduExpScore += 2; eduExpDetails.push('Experience or Projects evidence detected (+2/2)'); }
  else { eduExpDetails.push('Neither Experience nor Projects section detected (0/2)'); }

  categories.push({
    key: 'credentials',
    label: 'Education & Experience Info',
    score: eduExpScore,
    maxScore: 5,
    percentage: Math.round((eduExpScore / 5) * 100),
    details: eduExpDetails,
    tip: 'Include your degree, institution, graduation year, and either work experience, internships, or substantial projects.',
  });

  const overallScore = Math.max(0, Math.min(100, categories.reduce((sum, c) => sum + c.score, 0)));

  let band = 'Needs Work';
  if (overallScore >= 85) band = 'Strong Compatibility';
  else if (overallScore >= 70) band = 'Good Compatibility';
  else if (overallScore >= 50) band = 'Fair Compatibility';

  return {
    overallScore,
    band,
    wordCount,
    detectedSections,
    missingSections,
    detectedSkills: matchedSkills,
    actionVerbsFound: actionVerbMatches,
    quantifiedCount: quantifiedMatches.length,
    categories,
    strengths: strengths.length ? strengths : ['Resume text was extracted and parsed successfully.'],
    improvements: improvements.length ? improvements : ['Your resume meets all baseline deterministic checks. Consider tailoring keywords to each target job description.'],
    methodology:
      'Score is calculated deterministically out of 100 across 8 measurable checks: Contact Info (15), Section Completeness (20), Relevant Skills (15), Keywords (10), Bullet Quality (15), Readability & Length (10), Formatting Compatibility (10), and Education & Experience Info (5).',
    disclaimer:
      'This is an estimated ATS compatibility score based on transparent heuristic checks, not an output from a real employer ATS vendor or a guarantee of shortlisting or employment.',
  };
}
