import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Briefcase,
  FilePlus2,
  FileSearch,
  FolderOpen,
  Gauge,
  LayoutDashboard,
  LayoutTemplate,
  Menu,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { AiConfigStatus } from '../types';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/builder', label: 'Resume Builder', icon: FilePlus2 },
  { to: '/analyzer', label: 'Resume Analyzer', icon: FileSearch },
  { to: '/ats-checker', label: 'ATS Checker', icon: Gauge },
  { to: '/job-matcher', label: 'Job Matcher', icon: Briefcase },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/saved', label: 'Saved Resumes', icon: FolderOpen },
  { to: '/settings', label: 'Settings / About', icon: Settings },
];

export function BrandLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 group">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0f2544] to-[#6347f5] flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
        <Sparkles className="w-4.5 h-4.5 text-white" />
      </div>
      <div className="leading-tight">
        <div className={`text-sm font-extrabold tracking-tight ${dark ? 'text-white' : 'text-[#0f2544]'}`}>
          AI Resume Studio
        </div>
        <div className={`text-[10.5px] font-medium ${dark ? 'text-slate-300' : 'text-slate-500'}`}>
          Builder & Analyzer
        </div>
      </div>
    </Link>
  );
}

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiConfigStatus | null>(null);
  const location = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    api
      .getSettingsStatus()
      .then((res) => setAiStatus(res.ai))
      .catch(() => setAiStatus(null));
  }, []);

  const currentNav = NAV_ITEMS.find((n) => location.pathname.startsWith(n.to));

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0b192c] text-slate-200 flex flex-col border-r border-slate-800/80 transition-transform duration-200 lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
          <BrandLogo dark />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-900/40'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`
              }
            >
              <Icon className="w-4.5 h-4.5 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <Link
            to="/settings"
            className="block rounded-xl bg-white/5 border border-white/10 p-3 hover:bg-white/10 transition"
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-200">AI Provider</span>
              <span
                className={`inline-flex items-center gap-1.5 ${
                  aiStatus?.configured ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    aiStatus?.configured ? 'bg-emerald-400' : 'bg-amber-300'
                  }`}
                />
                {aiStatus?.configured ? 'Ready' : 'Setup'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 truncate">
              {aiStatus?.configured
                ? `${aiStatus.provider} · ${aiStatus.model}`
                : 'Configure .env API key for AI'}
            </p>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h1 className="text-base sm:text-lg font-bold text-[#0f2544] truncate">
                {currentNav?.label || 'AI Resume Builder & Analyzer'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link to="/builder" className="btn-primary !py-2 !px-3.5 !text-xs sm:!text-sm">
              <FilePlus2 className="w-4 h-4" />
              <span className="hidden sm:inline">New Resume</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
