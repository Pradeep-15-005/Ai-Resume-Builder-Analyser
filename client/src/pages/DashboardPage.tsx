import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  FilePlus2,
  FileSearch,
  FileText,
  Gauge,
  History,
  Sparkles,
} from 'lucide-react';
import { api } from '../services/api';
import type { DashboardStats } from '../types';
import { EmptyState, LoadingOverlay } from '../components/ui/Common';
import { formatRelativeDate } from '../utils/resumeDefaults';
import { useToast } from '../hooks/useToast';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .getDashboardStats()
      .then((data) => setStats(data))
      .catch((err) => showToast(err.message || 'Failed to load dashboard stats', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <LoadingOverlay message="Loading workspace statistics from SQLite..." />;

  const hasData =
    stats && (stats.totalResumes > 0 || stats.totalAnalyses > 0 || stats.totalJobMatches > 0);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0f2544] via-[#1b3668] to-[#5236e0] text-white p-6 sm:p-7 shadow-lg shadow-indigo-900/15 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
            <Sparkles className="w-3.5 h-3.5" /> Local Workspace Overview
          </span>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
            Build Smarter. Analyze Better. Get Hired.
          </h2>
          <p className="mt-1.5 text-sm text-indigo-100/90 max-w-xl">
            Every metric below is calculated live from your local SQLite database. Create a resume,
            upload a PDF/DOCX for analysis, or match a job description to get started.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/builder"
            className="inline-flex items-center gap-2 rounded-xl bg-white text-[#0f2544] font-semibold text-sm px-4 py-2.5 hover:bg-indigo-50 transition shadow-sm"
          >
            <FilePlus2 className="w-4 h-4" />
            Create New Resume
          </Link>
          <Link
            to="/analyzer"
            className="inline-flex items-center gap-2 rounded-xl bg-white/12 border border-white/25 text-white font-semibold text-sm px-4 py-2.5 hover:bg-white/20 transition"
          >
            <FileSearch className="w-4 h-4" />
            Analyze Existing
          </Link>
        </div>
      </div>

      {/* Stat Cards (strictly real DB numbers) */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Total Resumes Created"
          value={String(stats?.totalResumes ?? 0)}
          sub={stats?.totalResumes ? 'Saved in SQLite' : 'No resumes yet'}
          icon={FileText}
          accent="bg-blue-50 text-blue-700"
        />
        <StatCard
          label="Resumes Analyzed"
          value={String(stats?.totalAnalyses ?? 0)}
          sub="Full reviews & ATS checks"
          icon={FileSearch}
          accent="bg-indigo-50 text-indigo-700"
        />
        <StatCard
          label="Average ATS Score"
          value={stats?.averageAtsScore !== null && stats?.averageAtsScore !== undefined ? `${stats.averageAtsScore}/100` : '—'}
          sub={stats?.averageAtsScore !== null ? 'Estimated compatibility avg' : 'Run an ATS check first'}
          icon={Gauge}
          accent="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          label="Job Match Runs"
          value={String(stats?.totalJobMatches ?? 0)}
          sub={
            stats?.averageJobMatchScore !== null && stats?.averageJobMatchScore !== undefined
              ? `Avg alignment: ${stats.averageJobMatchScore}%`
              : 'No matches yet'
          }
          icon={Briefcase}
          accent="bg-violet-50 text-violet-700"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-5">
        <QuickActionCard
          to="/builder"
          icon={FilePlus2}
          title="Create New Resume"
          desc="Guided 7-step builder with live A4 preview, templates, AI enhancement, and PDF export."
          cta="Open Builder"
        />
        <QuickActionCard
          to="/analyzer"
          icon={FileSearch}
          title="Analyze Existing Resume"
          desc="Upload a PDF or DOCX resume to extract text, compute ATS checks, and get structured AI feedback."
          cta="Open Analyzer"
        />
        <QuickActionCard
          to="/job-matcher"
          icon={Briefcase}
          title="Match Job Description"
          desc="Paste a job posting and compare required skills and keywords honestly against your resume."
          cta="Open Matcher"
        />
      </div>

      {/* Recent Activity */}
      <div className="card-surface overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4.5 h-4.5 text-indigo-600" />
            <h3 className="text-base font-bold text-[#0f2544]">Recent Resume Activity</h3>
          </div>
          <Link to="/saved" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
            View all resumes
          </Link>
        </div>

        {!hasData || !stats?.recentActivity.length ? (
          <EmptyState
            icon={FileText}
            title="Your workspace is empty"
            description="Once you create a resume, run an ATS check, analyze an uploaded PDF/DOCX, or match a job description, your real activity history will appear here."
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Link to="/builder" className="btn-primary">
                  <FilePlus2 className="w-4 h-4" /> Create Your First Resume
                </Link>
                <Link to="/ats-checker" className="btn-secondary">
                  <Gauge className="w-4 h-4" /> Run ATS Check
                </Link>
              </div>
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {stats.recentActivity.map((item) => {
              const Icon =
                item.type === 'resume' ? FileText : item.type === 'analysis' ? FileSearch : Briefcase;
              const badge =
                item.type === 'resume'
                  ? 'Resume'
                  : item.detail === 'ats-check'
                  ? 'ATS Check'
                  : item.type === 'analysis'
                  ? 'AI Analysis'
                  : 'Job Match';
              const linkTo =
                item.type === 'resume'
                  ? `/builder/${item.id}`
                  : item.type === 'analysis'
                  ? '/analyzer'
                  : '/job-matcher';

              return (
                <Link
                  key={`${item.type}-${item.id}`}
                  to={linkTo}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{item.label}</p>
                      <p className="text-xs text-slate-500">
                        {badge} · {formatRelativeDate(item.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {item.score !== null && item.score !== undefined && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          item.score >= 80
                            ? 'bg-emerald-50 text-emerald-700'
                            : item.score >= 60
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {item.score}
                        {item.type === 'job-match' ? '%' : '/100'}
                      </span>
                    )}
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}) {
  return (
    <div className="card-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0f2544] tracking-tight">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{sub}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function QuickActionCard({
  to,
  icon: Icon,
  title,
  desc,
  cta,
}: {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  cta: string;
}) {
  return (
    <Link to={to} className="card-surface card-interactive p-5 flex flex-col">
      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3.5">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-base font-bold text-[#0f2544]">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed flex-1">{desc}</p>
      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
        {cta} <ArrowRight className="w-4 h-4" />
      </span>
    </Link>
  );
}
