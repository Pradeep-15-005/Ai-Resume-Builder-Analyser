import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { closeDb } from '../src/database/db.js';
import { generateResumePdfBuffer } from '../src/services/pdfGenerator.js';
import { calculateAtsScore } from '../src/services/atsScorer.js';
import { computeDeterministicJobMatch } from '../src/services/jobMatcher.js';

let server;
let baseUrl;
let tempDir;
let dbPath;
let createdResumeId;
let generatedPdfBuffer;

const sampleResumePayload = {
  title: 'Test Software Engineer Resume',
  template: 'modern-professional',
  personalInfo: {
    fullName: 'Riya Verma',
    email: 'riya.verma@example.edu',
    phone: '+91 98765 00001',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/riya-verma-test',
    github: 'github.com/riya-verma-test',
    portfolio: 'riyaverma.dev',
    summary:
      'Computer Science graduate skilled in full-stack JavaScript, TypeScript, React, Node.js, and SQL databases.',
  },
  education: [
    {
      degree: 'B.Tech in Computer Science',
      institution: 'Example Engineering College',
      graduationYear: '2026',
      grade: '8.9 CGPA',
      coursework: 'DBMS, Operating Systems, Data Structures, Algorithms',
    },
  ],
  experience: [
    {
      jobTitle: 'Backend Developer Intern',
      company: 'Test Cloud Systems',
      location: 'Remote',
      duration: 'May 2025 - Jul 2025',
      responsibilities:
        'Built REST API endpoints using Node.js, Express, and SQLite\nImplemented automated validation tests with Zod and Node test runner',
      achievements: 'Reduced manual API regression checks by 40%',
    },
  ],
  projects: [
    {
      title: 'AI Resume Studio',
      role: 'Full-Stack Developer',
      technologies: 'React, TypeScript, Express, SQLite, Tailwind CSS',
      description:
        'Developed a multi-step resume builder with live A4 preview and PDF export\nEngineered deterministic ATS compatibility checks across 8 weighted categories',
      achievements: 'Tested with 15+ sample resumes and 100% pass rate on API checks',
      link: 'github.com/example/ai-resume-studio',
    },
  ],
  skills: {
    languages: ['TypeScript', 'JavaScript', 'Python', 'SQL'],
    technical: ['REST API', 'Data Structures', 'Algorithms', 'DBMS'],
    frameworks: ['React', 'Node.js', 'Express', 'Tailwind CSS'],
    tools: ['Git', 'GitHub', 'Docker', 'Postman', 'SQLite'],
    soft: ['Problem Solving', 'Communication', 'Teamwork'],
  },
  certifications: [
    {
      type: 'certification',
      name: 'Web Engineering Foundations',
      issuer: 'Example Academy',
      year: '2025',
      details: 'Completed REST API and database design track',
    },
  ],
};

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resume-studio-test-'));
  dbPath = path.join(tempDir, 'test.sqlite');
  const app = createApp({ dbPath });
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  closeDb();
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('AI Resume Builder & Analyzer Backend Tests', () => {
  it('GET /api/health returns ok and AI configuration status without leaking keys', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(typeof body.ai.configured, 'boolean');
    assert.equal('apiKey' in body.ai, false);
  });

  it('Empty dashboard returns zero counts and null average ATS score', async () => {
    const res = await fetch(`${baseUrl}/api/dashboard/stats`);
    assert.equal(res.status, 200);
    const stats = await res.json();
    assert.equal(stats.totalResumes, 0);
    assert.equal(stats.totalAnalyses, 0);
    assert.equal(stats.totalJobMatches, 0);
    assert.equal(stats.averageAtsScore, null);
    assert.deepEqual(stats.recentActivity, []);
  });

  it('Rejects invalid resume input (missing fullName & bad email)', async () => {
    const res = await fetch(`${baseUrl}/api/resumes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Bad Resume',
        personalInfo: { fullName: '', email: 'not-an-email' },
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.code, 'VALIDATION_ERROR');
  });

  it('Creates, reads, updates, and persists a resume in SQLite', async () => {
    // Create
    const createRes = await fetch(`${baseUrl}/api/resumes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleResumePayload),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).resume;
    assert.ok(created.id);
    createdResumeId = created.id;
    assert.equal(created.personalInfo.fullName, 'Riya Verma');
    assert.equal(created.skills.languages.length, 4);

    // List
    const listRes = await fetch(`${baseUrl}/api/resumes`);
    const listBody = await listRes.json();
    assert.equal(listBody.resumes.length, 1);
    assert.equal(listBody.resumes[0].id, createdResumeId);

    // Update
    const updatedPayload = {
      ...sampleResumePayload,
      title: 'Updated Engineer Resume',
      template: 'software-developer',
    };
    const updRes = await fetch(`${baseUrl}/api/resumes/${createdResumeId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedPayload),
    });
    assert.equal(updRes.status, 200);
    const updated = (await updRes.json()).resume;
    assert.equal(updated.title, 'Updated Engineer Resume');
    assert.equal(updated.template, 'software-developer');
  });

  it('Generates a real downloadable A4 PDF from saved resume data', async () => {
    const res = await fetch(`${baseUrl}/api/resumes/${createdResumeId}/pdf`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /application\/pdf/);
    const arrBuf = await res.arrayBuffer();
    generatedPdfBuffer = Buffer.from(arrBuf);
    assert.ok(generatedPdfBuffer.length > 1000);
    assert.equal(generatedPdfBuffer.subarray(0, 5).toString(), '%PDF-');
  });

  it('Uploads the generated PDF and extracts readable text cleanly', async () => {
    const form = new FormData();
    const blob = new Blob([generatedPdfBuffer], { type: 'application/pdf' });
    form.append('resume', blob, 'riya_resume.pdf');

    const res = await fetch(`${baseUrl}/api/analysis/upload`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.fileType, 'pdf');
    assert.match(body.text, /Riya Verma/i);
    assert.match(body.text, /Backend Developer Intern/i);
  });

  it('Rejects unsupported file types during upload (.txt)', async () => {
    const form = new FormData();
    const blob = new Blob(['plain text resume'], { type: 'text/plain' });
    form.append('resume', blob, 'resume.txt');

    const res = await fetch(`${baseUrl}/api/analysis/upload`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 400);
  });

  it('Rejects fake PDF with wrong magic bytes', async () => {
    const form = new FormData();
    const blob = new Blob(['not actually a pdf file'], { type: 'application/pdf' });
    form.append('resume', blob, 'fake.pdf');

    const res = await fetch(`${baseUrl}/api/analysis/upload`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 400);
  });

  it('Calculates deterministic ATS score and stores it in SQLite history', async () => {
    const res = await fetch(`${baseUrl}/api/analysis/ats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeId: createdResumeId }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(typeof body.ats.overallScore, 'number');
    assert.ok(body.ats.overallScore >= 60 && body.ats.overallScore <= 100);
    assert.equal(body.ats.categories.length, 8);
    assert.ok(body.recordId);

    // Dashboard stats now reflect actual DB records
    const dashRes = await fetch(`${baseUrl}/api/dashboard/stats`);
    const stats = await dashRes.json();
    assert.equal(stats.totalResumes, 1);
    assert.equal(stats.totalAnalyses, 1);
    assert.equal(stats.averageAtsScore, body.ats.overallScore);
  });

  it('Computes honest job description matching with matching/missing skills', async () => {
    const jd = `
      Senior Full-Stack Engineer
      Required skills: React, TypeScript, Node.js, Express, SQLite, Docker, Kubernetes, GraphQL, AWS.
      Responsibilities: Build scalable backend APIs, deploy cloud microservices, write automated tests.
    `;
    const res = await fetch(`${baseUrl}/api/analysis/job-match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeId: createdResumeId,
        jobDescription: jd,
        includeAi: false,
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.matchingSkills.includes('react'));
    assert.ok(body.matchingSkills.includes('node.js'));
    assert.ok(body.missingSkills.includes('kubernetes'));
    assert.ok(body.missingSkills.includes('aws'));
    assert.ok(body.matchPercentage > 0 && body.matchPercentage < 100);
  });

  it('Returns explicit 503 AI_NOT_CONFIGURED (never fake AI data) when API key is unset', async () => {
    if (process.env.AI_API_KEY) return; // skip only if a real key is exported in shell
    const res = await fetch(`${baseUrl}/api/ai/summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeData: sampleResumePayload }),
    });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.code, 'AI_NOT_CONFIGURED');
  });

  it('Generates valid PDF buffers for all 4 templates without crashing', async () => {
    const templates = ['modern-professional', 'minimal-ats', 'software-developer', 'fresh-graduate'];
    for (const template of templates) {
      const buf = await generateResumePdfBuffer({ ...sampleResumePayload, template });
      assert.equal(buf.subarray(0, 5).toString(), '%PDF-');
      assert.ok(buf.length > 800);
    }
  });

  it('Unit test: ATS scorer & Job matcher produce stable deterministic results', () => {
    const text = 'Jane Doe\njane@example.com\n9876543210\nSUMMARY\nBuilt React and Node.js apps.\nSKILLS\nReact, Node.js, Python, SQL\nEDUCATION\nB.Tech 2026\nPROJECTS\n- Built REST API handling 500+ requests.';
    const a1 = calculateAtsScore(text);
    const a2 = calculateAtsScore(text);
    assert.equal(a1.overallScore, a2.overallScore);

    const jm = computeDeterministicJobMatch(text, 'React Node.js Python Docker Kubernetes engineer');
    assert.ok(jm.matchingSkills.includes('react'));
    assert.ok(jm.missingSkills.includes('docker'));
  });

  it('Deletes resume and clears workspace data cleanly', async () => {
    const delRes = await fetch(`${baseUrl}/api/resumes/${createdResumeId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const clearRes = await fetch(`${baseUrl}/api/dashboard/clear-data`, { method: 'DELETE' });
    assert.equal(clearRes.status, 200);

    const dashRes = await fetch(`${baseUrl}/api/dashboard/stats`);
    const stats = await dashRes.json();
    assert.equal(stats.totalResumes, 0);
    assert.equal(stats.totalAnalyses, 0);
    assert.equal(stats.totalJobMatches, 0);
  });
});
