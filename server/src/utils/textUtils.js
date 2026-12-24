// Safe text processing helpers (no logging of personal data)

export function cleanText(input, maxLen = 40000) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLen);
}

export function resumeObjectToPlainText(resume) {
  if (!resume) return '';
  const parts = [];
  const p = resume.personalInfo || {};

  if (p.fullName) parts.push(p.fullName);
  const contacts = [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean);
  if (contacts.length) parts.push(contacts.join(' | '));

  if (p.summary) {
    parts.push('\nPROFESSIONAL SUMMARY');
    parts.push(p.summary);
  }

  if (Array.isArray(resume.education) && resume.education.length) {
    parts.push('\nEDUCATION');
    for (const e of resume.education) {
      const line = [e.degree, e.institution, e.graduationYear, e.grade ? `Grade: ${e.grade}` : '']
        .filter(Boolean)
        .join(' - ');
      if (line) parts.push(line);
      if (e.coursework) parts.push(`Coursework: ${e.coursework}`);
    }
  }

  if (Array.isArray(resume.experience) && resume.experience.length) {
    parts.push('\nEXPERIENCE');
    for (const x of resume.experience) {
      const header = [x.jobTitle, x.company, x.location, x.duration].filter(Boolean).join(' | ');
      if (header) parts.push(header);
      if (x.responsibilities) {
        parts.push(formatAsBullets(x.responsibilities));
      }
      if (x.achievements) {
        parts.push(formatAsBullets(x.achievements));
      }
    }
  }

  if (Array.isArray(resume.projects) && resume.projects.length) {
    parts.push('\nPROJECTS');
    for (const pr of resume.projects) {
      const header = [pr.title, pr.role, pr.technologies ? `Tech: ${pr.technologies}` : ''].filter(Boolean).join(' | ');
      if (header) parts.push(header);
      if (pr.description) parts.push(formatAsBullets(pr.description));
      if (pr.achievements) parts.push(formatAsBullets(pr.achievements));
      if (pr.link) parts.push(pr.link);
    }
  }

  const s = resume.skills || {};
  const allSkills = [
    ...(s.technical || []),
    ...(s.languages || []),
    ...(s.frameworks || []),
    ...(s.tools || []),
    ...(s.soft || []),
  ].filter(Boolean);
  if (allSkills.length) {
    parts.push('\nSKILLS');
    if (s.technical?.length) parts.push(`Technical: ${s.technical.join(', ')}`);
    if (s.languages?.length) parts.push(`Programming Languages: ${s.languages.join(', ')}`);
    if (s.frameworks?.length) parts.push(`Frameworks: ${s.frameworks.join(', ')}`);
    if (s.tools?.length) parts.push(`Tools: ${s.tools.join(', ')}`);
    if (s.soft?.length) parts.push(`Soft Skills: ${s.soft.join(', ')}`);
  }

  if (Array.isArray(resume.certifications) && resume.certifications.length) {
    const certs = resume.certifications.filter((c) => c.type !== 'achievement' && c.type !== 'activity');
    const achs = resume.certifications.filter((c) => c.type === 'achievement' || c.type === 'activity');
    if (certs.length) {
      parts.push('\nCERTIFICATIONS');
      for (const c of certs) {
        parts.push([c.name, c.issuer, c.year, c.details].filter(Boolean).join(' - '));
      }
    }
    if (achs.length) {
      parts.push('\nACHIEVEMENTS & ACTIVITIES');
      for (const a of achs) {
        parts.push([a.name, a.issuer, a.year, a.details].filter(Boolean).join(' - '));
      }
    }
  }

  return cleanText(parts.join('\n'));
}

export function splitLines(text) {
  if (!text) return [];
  return String(text)
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s•\-*▪◦‣]+/, '').trim())
    .filter(Boolean);
}

function formatAsBullets(text) {
  const lines = splitLines(text);
  return lines.map((l) => `- ${l}`).join('\n');
}

export function countWords(text) {
  if (!text) return 0;
  const matches = String(text).trim().match(/[A-Za-z0-9+#._/-]+/g);
  return matches ? matches.length : 0;
}

export function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function containsTerm(haystackLower, term) {
  const needle = String(term).trim().toLowerCase();
  if (!needle) return false;
  // Special handling for tokens with symbols like c++, c#, .net, node.js
  if (/[^a-z0-9\s]/.test(needle)) {
    const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(needle)}(?:$|[^a-z0-9])`, 'i');
    return pattern.test(haystackLower);
  }
  const pattern = new RegExp(`\\b${escapeRegExp(needle)}\\b`, 'i');
  return pattern.test(haystackLower);
}

export function sanitizeFilename(name, fallback = 'resume') {
  const cleaned = String(name || fallback)
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}
