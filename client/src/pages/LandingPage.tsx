import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileDown,
  FileSearch,
  Gauge,
  LayoutTemplate,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { BrandLogo } from '../layouts/AppLayout';
import { ResumePreview } from '../components/resume/ResumePreview';
import { SAMPLE_PREVIEW_RESUME, TEMPLATE_META } from '../utils/resumeDefaults';

const FEATURES = [
  {
    icon: Wand2,
    title: 'AI Resume Builder',
    desc: 'Multi-step guided editor with AI-powered summary generation, action-verb bullet rewriting, and grounded skill suggestions.',
  },
  {
    icon: FileSearch,
    title: 'PDF & DOCX Analyzer',
    desc: 'Upload any existing resume to extract text securely and receive structured, section-by-section AI review and weak bullet feedback.',
  },
  {
    icon: Gauge,
    title: 'Transparent ATS Scorer',
    desc: 'Deterministic 0–100 compatibility score backed by 8 measurable checks—never an invented AI number.',
  },
  {
    icon: Briefcase,
    title: 'Job Description Matcher',
    desc: 'Compare your resume directly against a target job posting to reveal matching skills, missing keywords, and honest tailoring tips.',
  },
  {
    icon: LayoutTemplate,
    title: '4 A4 Templates',
    desc: 'Switch live between Modern Professional, Minimal ATS, Software Developer, and Fresh Graduate layouts.',
  },
  {
    icon: FileDown,
    title: 'Multi-Page PDF Export',
    desc: 'Download clean, properly aligned A4 PDFs generated directly from your saved SQLite resume data.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Build or Upload',
    desc: 'Create a resume step by step or upload an existing PDF/DOCX document for instant text extraction.',
  },
  {
    step: '02',
    title: 'Enhance & Analyze with AI',
    desc: 'Generate tailored summaries, sharpen project descriptions, and run structured qualitative reviews using your configured AI provider.',
  },
  {
    step: '03',
    title: 'Score & Match Jobs',
    desc: 'Verify ATS compatibility with measurable checks and compare honestly against target job descriptions.',
  },
  {
    step: '04',
    title: 'Export & Apply',
    desc: 'Choose an A4 template, preview the final layout, save it locally, and download a crisp PDF.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-[#0f2544] transition">Features</a>
            <a href="#how-it-works" className="hover:text-[#0f2544] transition">How It Works</a>
            <a href="#templates" className="hover:text-[#0f2544] transition">Templates</a>
            <Link to="/dashboard" className="hover:text-[#0f2544] transition">Dashboard</Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link to="/analyzer" className="btn-secondary !py-2 !px-3.5 !text-xs sm:!text-sm hidden sm:inline-flex">
              Analyze Resume
            </Link>
            <Link to="/builder" className="btn-primary !py-2 !px-4 !text-xs sm:!text-sm">
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-indigo-50/35 to-white pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="absolute -top-24 right-0 w-[520px] h-[520px] bg-violet-200/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-32 -left-24 w-[420px] h-[420px] bg-blue-200/25 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-200/70 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
              <Sparkles className="w-3.5 h-3.5" />
              Build Smarter. Analyze Better. Get Hired.
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-[#0f2544] leading-[1.08]">
              Create an{' '}
              <span className="bg-gradient-to-r from-[#0f2544] via-[#4f35d2] to-[#7c3aed] bg-clip-text text-transparent">
                ATS-Friendly Resume
              </span>{' '}
              with AI
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Build polished resumes from scratch, analyze existing PDF/DOCX uploads, measure real
              ATS compatibility, and tailor your application honestly for every job description—with
              full local data privacy.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/builder" className="btn-primary !px-6 !py-3 !text-base">
                Get Started
                <ArrowRight className="w-4.5 h-4.5" />
              </Link>
              <Link to="/analyzer" className="btn-secondary !px-6 !py-3 !text-base">
                <FileSearch className="w-4.5 h-4.5 text-indigo-600" />
                Analyze Resume
              </Link>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-3 text-xs font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Deterministic ATS Scoring
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Local SQLite Storage
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Server-Side AI Keys
              </span>
            </div>
          </div>

          {/* Hero visual preview */}
          <div className="lg:col-span-6 relative flex justify-center">
            <div className="relative w-full max-w-[460px]">
              <div className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-2xl shadow-navy-900/12 bg-white p-2">
                <ResumePreview resume={{ ...SAMPLE_PREVIEW_RESUME, template: 'modern-professional' }} scale={0.54} />
              </div>

              {/* Floating ATS indicator card */}
              <div className="hidden sm:flex items-center gap-3 absolute -left-8 bottom-10 bg-white rounded-2xl border border-slate-200 shadow-xl px-4 py-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                  <Gauge className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">Transparent Engine</div>
                  <div className="text-sm font-bold text-[#0f2544]">8 Measurable Checks</div>
                </div>
              </div>

              {/* Floating privacy card */}
              <div className="hidden sm:flex items-center gap-2.5 absolute -right-6 top-8 bg-[#0f2544] text-white rounded-2xl shadow-xl px-4 py-2.5">
                <ShieldCheck className="w-4.5 h-4.5 text-emerald-400" />
                <span className="text-xs font-semibold">Privacy-First Local DB</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
              Platform Capabilities
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#0f2544] tracking-tight">
              Everything you need from draft to job match
            </h2>
            <p className="mt-3 text-slate-600">
              Designed for honesty, clarity, and real-world usability—no fake scores, no hidden keys,
              no placeholder buttons.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card-surface card-interactive p-6">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0f2544] to-[#6347f5] text-white flex items-center justify-center mb-4 shadow-md shadow-indigo-500/20">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0f2544]">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
              Workflow
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#0f2544] tracking-tight">
              How It Works
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((item) => (
              <div key={item.step} className="card-surface p-6 relative">
                <span className="text-3xl font-extrabold text-indigo-100">{item.step}</span>
                <h3 className="mt-2 text-base font-bold text-[#0f2544]">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Template Previews */}
      <section id="templates" className="py-20 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                A4 Resume Gallery
              </span>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#0f2544] tracking-tight">
                Four clean, recruiter-ready templates
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Previews below use sample placeholder data only.
              </p>
            </div>
            <Link to="/templates" className="btn-secondary shrink-0">
              Explore All Templates
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TEMPLATE_META.map((tpl) => (
              <div key={tpl.id} className="card-surface card-interactive overflow-hidden flex flex-col">
                <div className="bg-slate-100 p-3 flex justify-center border-b border-slate-200 overflow-hidden h-[300px]">
                  <ResumePreview
                    resume={{ ...SAMPLE_PREVIEW_RESUME, template: tpl.id }}
                    scale={0.25}
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-600">
                    {tpl.bestFor}
                  </span>
                  <h3 className="text-base font-bold text-[#0f2544] mt-0.5">{tpl.name}</h3>
                  <p className="text-xs text-slate-600 mt-1 flex-1">{tpl.subtitle}</p>
                  <Link
                    to={`/builder?template=${tpl.id}`}
                    className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                  >
                    Use template <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0b192c] text-slate-300 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between gap-8">
          <div className="max-w-sm">
            <BrandLogo dark />
            <p className="mt-3 text-xs text-slate-400 leading-relaxed">
              &ldquo;Build Smarter. Analyze Better. Get Hired.&rdquo; — A privacy-first Generative
              AI mini project built with React, TypeScript, Express, SQLite, and configurable AI
              provider adapters.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-10 gap-y-4 text-sm">
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Workspace</div>
              <div className="flex flex-col gap-1.5">
                <Link to="/dashboard" className="hover:text-white transition">Dashboard</Link>
                <Link to="/builder" className="hover:text-white transition">Resume Builder</Link>
                <Link to="/saved" className="hover:text-white transition">Saved Resumes</Link>
                <Link to="/templates" className="hover:text-white transition">Templates</Link>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Analysis</div>
              <div className="flex flex-col gap-1.5">
                <Link to="/analyzer" className="hover:text-white transition">Resume Analyzer</Link>
                <Link to="/ats-checker" className="hover:text-white transition">ATS Checker</Link>
                <Link to="/job-matcher" className="hover:text-white transition">Job Matcher</Link>
                <Link to="/settings" className="hover:text-white transition">Settings / About</Link>
              </div>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-2 text-[11px] text-slate-500">
          <span>AI Resume Builder & Analyzer — Local Single-User Workspace</span>
          <span>ATS scores and AI reviews are estimates only and never guarantee employment.</span>
        </div>
      </footer>
    </div>
  );
}
