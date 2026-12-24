import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import type { SettingsStatus } from '../types';
import { ConfirmDialog, LoadingOverlay } from '../components/ui/Common';
import { useToast } from '../hooks/useToast';

export function SettingsPage() {
  const [status, setStatus] = useState<SettingsStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const { showToast } = useToast();

  const loadStatus = () => {
    setLoading(true);
    api
      .getSettingsStatus()
      .then((res) => setStatus(res))
      .catch((err) => showToast(err.message || 'Failed to load settings status', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleTestAi = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.testAiConnection();
      setTestResult({
        ok: res.connected,
        message: res.connected
          ? `Connected to ${res.provider} (${res.model}) successfully.`
          : 'Unexpected response from AI provider.',
      });
      showToast('AI provider connection verified!', 'success');
    } catch (err: any) {
      setTestResult({
        ok: false,
        message: err.message || 'AI connection test failed.',
      });
      showToast(err.message || 'AI connection test failed', 'error');
    } finally {
      setTesting(false);
    }
  };

  const handleClearData = async () => {
    setClearing(true);
    try {
      await api.clearAllData();
      setConfirmClear(false);
      showToast('All local resumes, analysis reports, and job match history cleared.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to clear workspace data', 'error');
    } finally {
      setClearing(false);
    }
  };

  if (loading) return <LoadingOverlay message="Loading system configuration..." />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-extrabold text-[#0f2544]">Settings & About</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Check backend AI configuration, privacy architecture, and manage your local SQLite data.
        </p>
      </div>

      {/* AI Configuration Status */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0f2544]">AI Provider Status</h3>
              <p className="text-xs text-slate-500">
                API keys are stored exclusively in backend environment variables (never sent to browser).
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={loadStatus} className="btn-secondary !py-1.5 !px-3 !text-xs">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={handleTestAi}
              disabled={testing}
              className="btn-primary !py-1.5 !px-3.5 !text-xs"
            >
              {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Test Connection
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <InfoBox
            label="Status"
            value={status?.ai.configured ? 'Configured' : 'Not Configured'}
            highlight={status?.ai.configured ? 'text-emerald-700' : 'text-amber-700'}
          />
          <InfoBox label="Provider" value={status?.ai.provider || 'Unset'} />
          <InfoBox label="Model" value={status?.ai.model || 'Unset'} />
          <InfoBox label="API Key" value={status?.ai.hasApiKey ? 'Set (hidden)' : 'Missing'} />
        </div>

        {!status?.ai.configured && status?.ai.missingFields.length ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Missing Configuration: {status.ai.missingFields.join(', ')}
            </p>
            <p className="leading-relaxed">
              Copy <code className="bg-white/70 px-1.5 py-0.5 rounded font-mono">.env.example</code>{' '}
              to <code className="bg-white/70 px-1.5 py-0.5 rounded font-mono">.env</code> in the
              project root, set your credentials, and restart the backend server:
            </p>
            <pre className="bg-slate-900 text-slate-100 rounded-lg p-3 overflow-x-auto text-[11px] leading-relaxed">
{`AI_PROVIDER=gemini
AI_MODEL=gemini-2.5-flash
AI_API_KEY=your_api_key_here
AI_BASE_URL=

# Or any OpenAI-compatible provider (OpenAI, Groq, OpenRouter, etc.):
# AI_PROVIDER=openai
# AI_MODEL=llama-3.3-70b-versatile
# AI_API_KEY=your_api_key_here
# AI_BASE_URL=https://api.groq.com/openai/v1`}
            </pre>
          </div>
        ) : null}

        {testResult && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
              testResult.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}
      </div>

      {/* System & Privacy */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="w-4.5 h-4.5 text-indigo-600" />
            <h3 className="text-sm font-bold text-[#0f2544]">Storage & Workspace</h3>
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
            <li><strong>Mode:</strong> Single-user local workspace (no fake auth layer)</li>
            <li><strong>Database:</strong> {status?.database || 'SQLite'}</li>
            <li><strong>Max Upload Size:</strong> {status?.maxUploadMb || 5} MB (PDF / DOCX only)</li>
            <li><strong>AI Rate Limit:</strong> {status?.aiRateLimitPerMin || 20} requests / minute</li>
          </ul>
        </div>

        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4.5 h-4.5 text-emerald-600" />
            <h3 className="text-sm font-bold text-[#0f2544]">Privacy & Ethics</h3>
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
            <li>• Resume text and API keys are never logged in server consoles.</li>
            <li>• Uploaded PDF/DOCX files are deleted immediately after text extraction.</li>
            <li>• ATS scores and job match percentages are deterministic and explainable.</li>
            <li>• AI prompts prohibit inventing experience, skills, or fake metrics.</li>
          </ul>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card-surface p-6 border-rose-200 bg-rose-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-rose-900">Clear All Stored Workspace Data</h3>
          <p className="text-xs text-rose-800/80 mt-0.5">
            Permanently deletes all saved resumes, analysis history, and job match records from your
            local SQLite database.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          className="inline-flex items-center justify-center gap-2 rounded-[0.625rem] bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm px-4 py-2 shrink-0 transition cursor-pointer"
        >
          <Trash2 className="w-4 h-4" /> Clear All Data
        </button>
      </div>

      {/* About */}
      <div className="card-surface p-6 space-y-2">
        <h3 className="text-sm font-bold text-[#0f2544]">About AI Resume Builder & Analyzer</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Built as a full-stack Generative AI mini project demonstrating clean separation between
          React + TypeScript + Tailwind CSS frontend, Express REST API backend, SQLite relational
          persistence, deterministic NLP/heuristic scoring engines, PDF/DOCX document parsing,
          PDFKit A4 generation, and a provider-agnostic AI adapter supporting Google Gemini and
          OpenAI-compatible endpoints.
        </p>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear All Local Data?"
        message="This will permanently erase every resume, ATS report, AI analysis, and job match record in your local SQLite database. This action cannot be undone."
        confirmLabel="Yes, Clear Everything"
        danger
        loading={clearing}
        onCancel={() => setConfirmClear(false)}
        onConfirm={handleClearData}
      />
    </div>
  );
}

function InfoBox({
  label,
  value,
  highlight = 'text-slate-900',
}: {
  label: string;
  value: string;
  highlight?: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5">
      <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div className={`text-sm font-bold mt-0.5 truncate ${highlight}`}>{value}</div>
    </div>
  );
}
