import crypto from 'node:crypto';
import { getDb, withTransaction } from './db.js';

const SKILL_CATEGORIES = ['technical', 'languages', 'frameworks', 'tools', 'soft'];

function makeId(prefix = 'id') {
  return `${prefix}_${crypto.randomUUID()}`;
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeSkillsObject(skills = {}) {
  const out = {
    technical: [],
    languages: [],
    frameworks: [],
    tools: [],
    soft: [],
  };
  for (const cat of SKILL_CATEGORIES) {
    const list = Array.isArray(skills[cat]) ? skills[cat] : [];
    const seen = new Set();
    for (const raw of list) {
      const clean = String(raw ?? '').trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        out[cat].push(clean);
      }
    }
  }
  return out;
}

function writeChildRecords(db, resumeId, data) {
  const personal = data.personalInfo || {};
  db.prepare(`
    INSERT INTO personal_info (
      resume_id, full_name, email, phone, location, linkedin, github, portfolio, summary
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    resumeId,
    personal.fullName || '',
    personal.email || '',
    personal.phone || '',
    personal.location || '',
    personal.linkedin || '',
    personal.github || '',
    personal.portfolio || '',
    personal.summary || ''
  );

  const eduStmt = db.prepare(`
    INSERT INTO education (id, resume_id, degree, institution, graduation_year, grade, coursework, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  (data.education || []).forEach((edu, idx) => {
    eduStmt.run(
      makeId('edu'),
      resumeId,
      edu.degree || '',
      edu.institution || '',
      edu.graduationYear || '',
      edu.grade || '',
      edu.coursework || '',
      idx
    );
  });

  const expStmt = db.prepare(`
    INSERT INTO experience (id, resume_id, job_title, company, location, duration, responsibilities, achievements, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  (data.experience || []).forEach((exp, idx) => {
    expStmt.run(
      makeId('exp'),
      resumeId,
      exp.jobTitle || '',
      exp.company || '',
      exp.location || '',
      exp.duration || '',
      exp.responsibilities || '',
      exp.achievements || '',
      idx
    );
  });

  const projStmt = db.prepare(`
    INSERT INTO projects (id, resume_id, title, role, technologies, description, achievements, link, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  (data.projects || []).forEach((proj, idx) => {
    projStmt.run(
      makeId('prj'),
      resumeId,
      proj.title || '',
      proj.role || '',
      proj.technologies || '',
      proj.description || '',
      proj.achievements || '',
      proj.link || '',
      idx
    );
  });

  const skillsObj = normalizeSkillsObject(data.skills);
  const skillStmt = db.prepare(`
    INSERT INTO skills (id, resume_id, category, name, sort_order)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const cat of SKILL_CATEGORIES) {
    skillsObj[cat].forEach((name, idx) => {
      skillStmt.run(makeId('skl'), resumeId, cat, name, idx);
    });
  }

  const certStmt = db.prepare(`
    INSERT INTO certifications (id, resume_id, type, name, issuer, year, details, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  (data.certifications || []).forEach((cert, idx) => {
    certStmt.run(
      makeId('crt'),
      resumeId,
      cert.type || 'certification',
      cert.name || '',
      cert.issuer || '',
      cert.year || '',
      cert.details || '',
      idx
    );
  });
}

function hydrateResume(db, row) {
  if (!row) return null;
  const personalRow = db.prepare('SELECT * FROM personal_info WHERE resume_id = ?').get(row.id) || {};
  const educationRows = db.prepare('SELECT * FROM education WHERE resume_id = ? ORDER BY sort_order ASC').all(row.id);
  const experienceRows = db.prepare('SELECT * FROM experience WHERE resume_id = ? ORDER BY sort_order ASC').all(row.id);
  const projectRows = db.prepare('SELECT * FROM projects WHERE resume_id = ? ORDER BY sort_order ASC').all(row.id);
  const skillRows = db.prepare('SELECT * FROM skills WHERE resume_id = ? ORDER BY sort_order ASC').all(row.id);
  const certRows = db.prepare('SELECT * FROM certifications WHERE resume_id = ? ORDER BY sort_order ASC').all(row.id);

  const skills = {
    technical: [],
    languages: [],
    frameworks: [],
    tools: [],
    soft: [],
  };
  for (const s of skillRows) {
    if (skills[s.category]) skills[s.category].push(s.name);
  }

  return {
    id: row.id,
    title: row.title,
    template: row.template,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    personalInfo: {
      fullName: personalRow.full_name || '',
      email: personalRow.email || '',
      phone: personalRow.phone || '',
      location: personalRow.location || '',
      linkedin: personalRow.linkedin || '',
      github: personalRow.github || '',
      portfolio: personalRow.portfolio || '',
      summary: personalRow.summary || '',
    },
    education: educationRows.map((e) => ({
      id: e.id,
      degree: e.degree,
      institution: e.institution,
      graduationYear: e.graduation_year,
      grade: e.grade,
      coursework: e.coursework,
    })),
    experience: experienceRows.map((e) => ({
      id: e.id,
      jobTitle: e.job_title,
      company: e.company,
      location: e.location,
      duration: e.duration,
      responsibilities: e.responsibilities,
      achievements: e.achievements,
    })),
    projects: projectRows.map((p) => ({
      id: p.id,
      title: p.title,
      role: p.role,
      technologies: p.technologies,
      description: p.description,
      achievements: p.achievements,
      link: p.link,
    })),
    skills,
    certifications: certRows.map((c) => ({
      id: c.id,
      type: c.type,
      name: c.name,
      issuer: c.issuer,
      year: c.year,
      details: c.details,
    })),
  };
}

export function createResume(data) {
  const db = getDb();
  const id = makeId('res');
  const now = nowIso();
  withTransaction(db, () => {
    db.prepare(`
      INSERT INTO resumes (id, title, template, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, data.title, data.template || 'modern-professional', now, now);
    writeChildRecords(db, id, data);
  });
  return getResumeById(id);
}

export function listResumes() {
  const db = getDb();
  const rows = db.prepare(`
    SELECT r.*, p.full_name, p.email, p.location,
           (SELECT COUNT(*) FROM education e WHERE e.resume_id = r.id) AS education_count,
           (SELECT COUNT(*) FROM experience x WHERE x.resume_id = r.id) AS experience_count,
           (SELECT COUNT(*) FROM projects pr WHERE pr.resume_id = r.id) AS project_count,
           (SELECT COUNT(*) FROM skills s WHERE s.resume_id = r.id) AS skill_count,
           (SELECT MAX(a.ats_score) FROM analysis_history a WHERE a.resume_id = r.id AND a.ats_score IS NOT NULL) AS best_ats_score
    FROM resumes r
    LEFT JOIN personal_info p ON p.resume_id = r.id
    ORDER BY r.updated_at DESC
  `).all();

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    template: r.template,
    fullName: r.full_name || '',
    email: r.email || '',
    location: r.location || '',
    educationCount: Number(r.education_count || 0),
    experienceCount: Number(r.experience_count || 0),
    projectCount: Number(r.project_count || 0),
    skillCount: Number(r.skill_count || 0),
    bestAtsScore: r.best_ats_score !== null ? Number(r.best_ats_score) : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export function getResumeById(id) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM resumes WHERE id = ?').get(id);
  return hydrateResume(db, row);
}

export function updateResume(id, data) {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM resumes WHERE id = ?').get(id);
  if (!existing) return null;

  const now = nowIso();
  withTransaction(db, () => {
    db.prepare(`
      UPDATE resumes SET title = ?, template = ?, updated_at = ? WHERE id = ?
    `).run(data.title, data.template || 'modern-professional', now, id);

    db.prepare('DELETE FROM personal_info WHERE resume_id = ?').run(id);
    db.prepare('DELETE FROM education WHERE resume_id = ?').run(id);
    db.prepare('DELETE FROM experience WHERE resume_id = ?').run(id);
    db.prepare('DELETE FROM projects WHERE resume_id = ?').run(id);
    db.prepare('DELETE FROM skills WHERE resume_id = ?').run(id);
    db.prepare('DELETE FROM certifications WHERE resume_id = ?').run(id);

    writeChildRecords(db, id, data);
  });
  return getResumeById(id);
}

export function updateResumeTemplate(id, template) {
  const db = getDb();
  const now = nowIso();
  const res = db.prepare('UPDATE resumes SET template = ?, updated_at = ? WHERE id = ?').run(template, now, id);
  if (res.changes === 0) return null;
  return getResumeById(id);
}

export function deleteResume(id) {
  const db = getDb();
  const res = db.prepare('DELETE FROM resumes WHERE id = ?').run(id);
  return res.changes > 0;
}

export function saveAnalysisRecord({ resumeId = null, sourceName, analysisType, atsScore = null, extractedTextLength = 0, result }) {
  const db = getDb();
  const id = makeId('anl');
  const now = nowIso();
  db.prepare(`
    INSERT INTO analysis_history (
      id, resume_id, source_name, analysis_type, ats_score, extracted_text_length, result_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    resumeId,
    sourceName,
    analysisType,
    atsScore !== null && atsScore !== undefined ? Math.round(Number(atsScore)) : null,
    extractedTextLength,
    JSON.stringify(result),
    now
  );

  return {
    id,
    resumeId,
    sourceName,
    analysisType,
    atsScore: atsScore !== null && atsScore !== undefined ? Math.round(Number(atsScore)) : null,
    extractedTextLength,
    result,
    createdAt: now,
  };
}

export function listAnalysisHistory(limit = 30) {
  const db = getDb();
  const rows = db.prepare(`
    SELECT * FROM analysis_history ORDER BY created_at DESC LIMIT ?
  `).all(limit);
  return rows.map((r) => ({
    id: r.id,
    resumeId: r.resume_id,
    sourceName: r.source_name,
    analysisType: r.analysis_type,
    atsScore: r.ats_score !== null ? Number(r.ats_score) : null,
    extractedTextLength: Number(r.extracted_text_length || 0),
    result: safeJsonParse(r.result_json, {}),
    createdAt: r.created_at,
  }));
}

export function deleteAnalysisRecord(id) {
  const db = getDb();
  const res = db.prepare('DELETE FROM analysis_history WHERE id = ?').run(id);
  return res.changes > 0;
}

export function saveJobMatchRecord({ resumeId = null, resumeLabel, jobTitle = '', matchScore, result }) {
  const db = getDb();
  const id = makeId('jm');
  const now = nowIso();
  db.prepare(`
    INSERT INTO job_match_history (
      id, resume_id, resume_label, job_title, match_score, result_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    resumeId,
    resumeLabel,
    jobTitle,
    Math.round(Number(matchScore)),
    JSON.stringify(result),
    now
  );

  return {
    id,
    resumeId,
    resumeLabel,
    jobTitle,
    matchScore: Math.round(Number(matchScore)),
    result,
    createdAt: now,
  };
}

export function listJobMatchHistory(limit = 30) {
  const db = getDb();
  const rows = db.prepare(`
    SELECT * FROM job_match_history ORDER BY created_at DESC LIMIT ?
  `).all(limit);
  return rows.map((r) => ({
    id: r.id,
    resumeId: r.resume_id,
    resumeLabel: r.resume_label,
    jobTitle: r.job_title,
    matchScore: Number(r.match_score),
    result: safeJsonParse(r.result_json, {}),
    createdAt: r.created_at,
  }));
}

export function deleteJobMatchRecord(id) {
  const db = getDb();
  const res = db.prepare('DELETE FROM job_match_history WHERE id = ?').run(id);
  return res.changes > 0;
}

export function getDashboardStats() {
  const db = getDb();
  const totalResumes = Number(db.prepare('SELECT COUNT(*) AS c FROM resumes').get().c || 0);
  const totalAnalyses = Number(db.prepare('SELECT COUNT(*) AS c FROM analysis_history').get().c || 0);
  const totalJobMatches = Number(db.prepare('SELECT COUNT(*) AS c FROM job_match_history').get().c || 0);
  const avgAtsRow = db.prepare('SELECT AVG(ats_score) AS avg_score FROM analysis_history WHERE ats_score IS NOT NULL').get();
  const averageAtsScore = avgAtsRow?.avg_score !== null && avgAtsRow?.avg_score !== undefined
    ? Math.round(Number(avgAtsRow.avg_score))
    : null;

  const avgMatchRow = db.prepare('SELECT AVG(match_score) AS avg_score FROM job_match_history').get();
  const averageJobMatchScore = avgMatchRow?.avg_score !== null && avgMatchRow?.avg_score !== undefined
    ? Math.round(Number(avgMatchRow.avg_score))
    : null;

  const recentResumes = db.prepare(`
    SELECT id, title AS label, template AS detail, 'resume' AS type, NULL AS score, updated_at AS createdAt
    FROM resumes ORDER BY updated_at DESC LIMIT 6
  `).all();

  const recentAnalyses = db.prepare(`
    SELECT id, source_name AS label, analysis_type AS detail, 'analysis' AS type, ats_score AS score, created_at AS createdAt
    FROM analysis_history ORDER BY created_at DESC LIMIT 6
  `).all();

  const recentMatches = db.prepare(`
    SELECT id, COALESCE(NULLIF(job_title, ''), resume_label) AS label, resume_label AS detail, 'job-match' AS type, match_score AS score, created_at AS createdAt
    FROM job_match_history ORDER BY created_at DESC LIMIT 6
  `).all();

  const recentActivity = [...recentResumes, ...recentAnalyses, ...recentMatches]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  return {
    totalResumes,
    totalAnalyses,
    totalJobMatches,
    averageAtsScore,
    averageJobMatchScore,
    recentActivity,
  };
}

export function clearAllWorkspaceData() {
  const db = getDb();
  withTransaction(db, () => {
    db.prepare('DELETE FROM analysis_history').run();
    db.prepare('DELETE FROM job_match_history').run();
    db.prepare('DELETE FROM resumes').run();
  });
  return { cleared: true };
}

function safeJsonParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
