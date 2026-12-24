# AI Resume Builder & Analyzer

> **Build Smarter. Analyze Better. Get Hired.**

A full-stack, SaaS-style Generative AI web application for building ATS-friendly resumes, analyzing uploaded PDF/DOCX documents, calculating transparent compatibility scores, matching resumes against job descriptions, and exporting clean multi-page A4 PDFs — backed by SQLite and a configurable backend AI provider adapter.

---

## Project Objectives

1. Provide a guided, multi-step resume creation experience with live A4 preview and template switching.
2. Integrate Generative AI responsibly via backend environment variables (never exposing API keys to the browser).
3. Ground AI assistance strictly in user-provided information without fabricating experience, metrics, or guarantees.
4. Combine qualitative AI feedback with deterministic, transparent ATS scoring and job keyword matching.
5. Persist all resumes, analysis reports, and job match history locally using SQLite.

---

## Key Features

- **Landing Page** — Modern SaaS introduction, features overview, workflow steps, live sample template gallery, and working navigation.
- **Dashboard** — Real-time metrics pulled directly from SQLite (total resumes, resumes analyzed, average ATS score, job match count, recent activity) with a clean empty state when no data exists.
- **7-Step AI Resume Builder** — Personal info, Education (multiple), Experience (multiple), Projects (multiple), Skills (5 categories), Certifications/Achievements/Activities, and Template Generation & Export.
  - AI Professional Summary Generator (3 options, tone selection, regeneration)
  - AI Experience Enhancer & Project Description Improver (action verbs, no invented metrics)
  - AI Skill Suggestions (clearly separated from confirmed skills)
  - Live A4 preview, template switching, PDF preview modal, and A4 PDF download
- **4 A4 Resume Templates** — *Modern Professional*, *Minimal ATS-Friendly*, *Software Developer*, and *Fresh Graduate*.
- **AI Resume Analyzer** — Upload PDF or DOCX (max 5 MB, magic-byte validated, temp file auto-deleted), review extracted text, and receive structured section evaluations, strengths, weaknesses, missing sections, weak bullet rewrites, grammar tips, formatting tips, and action verbs.
- **Deterministic ATS Checker (0–100)** — Transparent scoring across 8 measurable checks (works even without an AI API key). Includes visual circular progress indicator, category breakdown, methodology explanation, and disclaimer.
- **Job Description Matcher** — Compare any saved or uploaded resume against a pasted job description to compute estimated skill/keyword overlap, missing skills, relevant resume lines, and optional AI honest tailoring guidance.
- **Saved Resumes** — Search, edit, export PDF, jump to ATS/Job Matcher, or delete saved resumes.
- **Settings / About** — Inspect backend AI configuration status (keys hidden), run a live AI connection test, review privacy safeguards, and clear all local SQLite data.

---

## Functional & Non-Functional Highlights

- **FR-01 to FR-22:** Full CRUD for resumes, multi-entry sections, AI summary/enhancement/skills, live preview, template switching, PDF export, PDF/DOCX upload & extraction, AI resume analysis, deterministic ATS scoring, JD matching, saved history, real SQLite dashboard stats, explicit AI-unavailable errors, and clear-data control.
- **Security & Privacy (NFR-10 to NFR-13):**
  - API keys live strictly in backend `.env` (never exposed to browser or logs).
  - Resume text is never printed to server logs.
  - Uploaded files are restricted to PDF/DOCX, capped at 5 MB, verified by magic bytes, renamed with UUIDs, and deleted immediately after text extraction.
  - Manual resume editing, templates, PDF/DOCX extraction, deterministic ATS scoring, deterministic job matching, and PDF export all work even if the AI API is unavailable.
  - No fake statistics or fabricated AI results.
  - **Single-user local workspace** (no multi-user authentication layer).

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS v4, React Router v6, Lucide React |
| Backend | Node.js (ESM), Express 4, Zod validation, Helmet, CORS, Multer |
| Database | SQLite via Node built-in `node:sqlite` (`DatabaseSync`, zero native build tools required) |
| Resume Processing | `unpdf` (modern PDF.js text extraction), `mammoth` (DOCX extraction), `pdfkit` (A4 multi-page PDF generation) |
| AI Integration | Configurable REST adapter supporting **Google Gemini API** and **OpenAI-compatible APIs** (OpenAI, Groq, OpenRouter, Ollama, etc.) |

---

## Architecture Overview

```text
React + TypeScript (Vite :5173)
          │
          │  REST API (/api/*)
          ▼
Express Backend (:5000)
  ├── Controllers & Zod Validation
  ├── AI Service Adapter (gemini | openai-compatible) ──► External AI Provider (only on user action)
  ├── Document Parser (unpdf / mammoth) ──► Temp file auto-deleted
  ├── Deterministic ATS Scorer (8 checks, 0–100)
  ├── Deterministic Job Matcher (75% skills + 25% keywords)
  ├── PDFKit A4 Generator (4 templates, multi-page)
  └── SQLite Repository (node:sqlite) ──► server/data/resume_studio.sqlite
```

---

## Project Structure

```text
AI_Resume_builder-analyzer/
├── package.json                 # Root helper scripts
├── .env.example                 # Environment variable template
├── .gitignore
├── README.md
├── server/
│   ├── package.json
│   ├── uploads/                 # Temporary upload folder (auto-cleaned)
│   ├── src/
│   │   ├── index.js             # Entry point
│   │   ├── app.js               # Express app factory
│   │   ├── config.js            # Env config loader (no secret leaks)
│   │   ├── database/
│   │   │   ├── db.js            # SQLite connection & schema migrations
│   │   │   ├── init.js          # Standalone DB init script
│   │   │   └── resumeRepository.js
│   │   ├── middleware/
│   │   │   ├── upload.js        # Multer PDF/DOCX upload filter
│   │   │   ├── rateLimit.js     # AI endpoint rate limiter
│   │   │   └── errorHandler.js
│   │   ├── services/
│   │   │   ├── aiService.js     # Gemini & OpenAI-compatible adapter
│   │   │   ├── resumePrompts.js # Grounded anti-hallucination prompts
│   │   │   ├── documentParser.js
│   │   │   ├── atsScorer.js
│   │   │   ├── jobMatcher.js
│   │   │   └── pdfGenerator.js
│   │   ├── controllers/
│   │   ├── routes/
│   │   └── utils/
│   └── tests/
│       └── api.test.js          # Automated integration & unit tests
└── client/
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── index.html
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── index.css
        ├── types/index.ts
        ├── services/api.ts
        ├── hooks/useToast.tsx
        ├── utils/resumeDefaults.ts
        ├── layouts/AppLayout.tsx
        ├── components/
        │   ├── ui/Common.tsx
        │   └── resume/ResumePreview.tsx
        └── pages/
            ├── LandingPage.tsx
            ├── DashboardPage.tsx
            ├── BuilderPage.tsx
            ├── AnalyzerPage.tsx
            ├── AtsCheckerPage.tsx
            ├── JobMatcherPage.tsx
            ├── TemplatesPage.tsx
            ├── SavedResumesPage.tsx
            └── SettingsPage.tsx
```

---

## Database Schema (SQLite)

Tables initialized automatically on backend startup (or manually via `npm run db:init`):
- `resumes` — metadata, title, template ID, timestamps
- `personal_info` — contact links & professional summary (`ON DELETE CASCADE`)
- `education` — multiple education records (`ON DELETE CASCADE`)
- `experience` — multiple work/internship records (`ON DELETE CASCADE`)
- `projects` — multiple project records (`ON DELETE CASCADE`)
- `skills` — categorized skills (`technical`, `languages`, `frameworks`, `tools`, `soft`)
- `certifications` — certifications, achievements, and activities
- `analysis_history` — full AI analysis & ATS check reports
- `job_match_history` — job description matching reports

---

## Installation & Setup

### Prerequisites
- **Node.js v22.5+** (developed and tested on Node.js v26.14.0, which includes built-in `node:sqlite`)
- **npm** (on Windows PowerShell if script execution is restricted, use `npm.cmd`)

### 1. Install Dependencies

```bash
npm run install:all
```

*(On Windows PowerShell if `npm.ps1` is blocked, run:)*

```powershell
npm.cmd --prefix server install
npm.cmd --prefix client install
```

### 2. Configure Backend Environment Variables

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

*(On Windows PowerShell: `Copy-Item .env.example .env`)*

Edit `.env` with your chosen free AI provider credentials:

#### Option A: Google Gemini API
```env
PORT=5000
DATABASE_PATH=./data/resume_studio.sqlite
AI_PROVIDER=gemini
AI_MODEL=gemini-2.5-flash
AI_API_KEY=your_gemini_api_key_here
AI_BASE_URL=
```

#### Option B: OpenAI-Compatible API (e.g., Groq, OpenRouter, OpenAI)
```env
PORT=5000
DATABASE_PATH=./data/resume_studio.sqlite
AI_PROVIDER=openai
AI_MODEL=llama-3.3-70b-versatile
AI_API_KEY=your_api_key_here
AI_BASE_URL=https://api.groq.com/openai/v1
```

> **Security Note:** Never commit `.env` to Git and never put API keys inside `client/` or `VITE_*` variables.

### 3. Initialize the Database (Optional — also auto-runs on startup)

```bash
npm run db:init
```

---

## Running the Application

Open **two terminals** from the project root:

### Terminal 1 — Start the Backend API (`http://localhost:5000`)
```bash
npm run dev:server
```

### Terminal 2 — Start the Frontend Dev Server (`http://localhost:5173`)
```bash
npm run dev:client
```

Then open **http://localhost:5173** in your browser.

*(Optional production build: run `npm run build` and then `npm start` — Express automatically serves the built `client/dist/` bundle on `http://localhost:5000`.)*

---

## Testing

Run the automated backend integration & unit test suite:

```bash
npm run test:server
```

Build and type-check the frontend:

```bash
npm run build:client
```

*(On Windows PowerShell use `npm.cmd` if `npm.ps1` is blocked.)*

---

## Known Limitations

- **Single-user local workspace:** Designed for local college demonstration; no user login/multi-tenant auth is implemented.
- **Scanned PDFs:** Image-only or password-protected PDFs cannot be extracted by text-based PDF parsing (`unpdf`). Upload a text-based PDF or DOCX.
- **AI Provider Dependency:** Qualitative AI generation and full AI analysis require a valid `AI_PROVIDER`, `AI_MODEL`, and `AI_API_KEY` in `.env`. Without them, the server honestly returns HTTP `503 AI_NOT_CONFIGURED`, while manual editing, templates, PDF/DOCX extraction, deterministic ATS scoring, deterministic job matching, and PDF export remain fully functional.
- **ATS & Match Estimates:** Scores are transparent heuristic estimates and do not represent proprietary employer ATS systems or guarantee shortlisting/hiring.
- **DOCX Formatting:** Text is extracted cleanly via `mammoth`, though complex tables or text boxes inside Word documents may lose visual positioning.
