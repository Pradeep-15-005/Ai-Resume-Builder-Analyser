import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';

let dbInstance = null;

export function getDb(customPath = null) {
  if (customPath) {
    return openAndMigrate(customPath);
  }
  if (!dbInstance) {
    dbInstance = openAndMigrate(config.databasePath);
  }
  return dbInstance;
}

export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function initDatabase(targetPath = config.databasePath) {
  const db = openAndMigrate(targetPath);
  if (targetPath !== config.databasePath) {
    db.close();
  } else {
    dbInstance = db;
  }
  return true;
}

function openAndMigrate(dbPath) {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS resumes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      template TEXT NOT NULL DEFAULT 'modern-professional',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS personal_info (
      resume_id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      linkedin TEXT NOT NULL DEFAULT '',
      github TEXT NOT NULL DEFAULT '',
      portfolio TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS education (
      id TEXT PRIMARY KEY,
      resume_id TEXT NOT NULL,
      degree TEXT NOT NULL DEFAULT '',
      institution TEXT NOT NULL DEFAULT '',
      graduation_year TEXT NOT NULL DEFAULT '',
      grade TEXT NOT NULL DEFAULT '',
      coursework TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS experience (
      id TEXT PRIMARY KEY,
      resume_id TEXT NOT NULL,
      job_title TEXT NOT NULL DEFAULT '',
      company TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      duration TEXT NOT NULL DEFAULT '',
      responsibilities TEXT NOT NULL DEFAULT '',
      achievements TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      resume_id TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT '',
      technologies TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      achievements TEXT NOT NULL DEFAULT '',
      link TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY,
      resume_id TEXT NOT NULL,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS certifications (
      id TEXT PRIMARY KEY,
      resume_id TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'certification',
      name TEXT NOT NULL DEFAULT '',
      issuer TEXT NOT NULL DEFAULT '',
      year TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS analysis_history (
      id TEXT PRIMARY KEY,
      resume_id TEXT,
      source_name TEXT NOT NULL,
      analysis_type TEXT NOT NULL,
      ats_score INTEGER,
      extracted_text_length INTEGER NOT NULL DEFAULT 0,
      result_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS job_match_history (
      id TEXT PRIMARY KEY,
      resume_id TEXT,
      resume_label TEXT NOT NULL,
      job_title TEXT NOT NULL DEFAULT '',
      match_score INTEGER NOT NULL,
      result_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_education_resume ON education(resume_id);
    CREATE INDEX IF NOT EXISTS idx_experience_resume ON experience(resume_id);
    CREATE INDEX IF NOT EXISTS idx_projects_resume ON projects(resume_id);
    CREATE INDEX IF NOT EXISTS idx_skills_resume ON skills(resume_id);
    CREATE INDEX IF NOT EXISTS idx_certifications_resume ON certifications(resume_id);
    CREATE INDEX IF NOT EXISTS idx_analysis_created ON analysis_history(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_job_match_created ON job_match_history(created_at DESC);
  `);

  return db;
}

export function withTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
