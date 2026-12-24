import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Download,
  Edit3,
  FilePlus2,
  FileText,
  Gauge,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react';
import { api, triggerBlobDownload } from '../services/api';
import type { ResumeListItem } from '../types';
import { ConfirmDialog, EmptyState, LoadingOverlay } from '../components/ui/Common';
import { formatRelativeDate, getTemplateName } from '../utils/resumeDefaults';
import { useToast } from '../hooks/useToast';

export function SavedResumesPage() {
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ResumeListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const { showToast } = useToast();

  const loadResumes = () => {
    setLoading(true);
    api
      .listResumes()
      .then((res) => setResumes(res.resumes))
      .catch((err) => showToast(err.message || 'Could not load saved resumes', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteResume(deleteTarget.id);
      setResumes((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.title}"`, 'success');
      setDeleteTarget(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to delete resume', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadPdf = async (item: ResumeListItem) => {
    setDownloadingId(item.id);
    try {
      const blob = await api.downloadSavedResumePdf(item.id);
      const safeName = (item.fullName || item.title || 'resume').replace(/[^a-zA-Z0-9._-]+/g, '_');
      triggerBlobDownload(blob, `${safeName}.pdf`);
      showToast('PDF downloaded successfully', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to export PDF', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const filtered = resumes.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.title.toLowerCase().includes(q) ||
      r.fullName.toLowerCase().includes(q) ||
      r.template.toLowerCase().includes(q)
    );
  });

  if (loading) return <LoadingOverlay message="Loading saved resumes..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#0f2544]">Saved Resumes</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {resumes.length} resume{resumes.length === 1 ? '' : 's'} stored locally in SQLite.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {resumes.length > 0 && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search resumes..."
                className="input-field !pl-9 !py-2 w-52 sm:w-64"
              />
            </div>
          )}
          <Link to="/builder" className="btn-primary shrink-0">
            <FilePlus2 className="w-4 h-4" />
            New Resume
          </Link>
        </div>
      </div>

      {resumes.length === 0 ? (
        <div className="card-surface">
          <EmptyState
            icon={FileText}
            title="No saved resumes yet"
            description="Create your first resume in the 7-step AI Resume Builder. It will persist locally in SQLite across server restarts."
            action={
              <Link to="/builder" className="btn-primary">
                <FilePlus2 className="w-4 h-4" /> Create Resume
              </Link>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          No resumes match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div key={item.id} className="card-surface card-interactive p-5 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center rounded-md bg-indigo-50 text-indigo-700 px-2 py-0.5 text-[11px] font-semibold">
                    {getTemplateName(item.template)}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-[#0f2544] truncate">{item.title}</h3>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {item.fullName || 'Unnamed candidate'} · Updated {formatRelativeDate(item.updatedAt)}
                  </p>
                </div>
                {item.bestAtsScore !== null && (
                  <div className="text-right shrink-0">
                    <div className="text-lg font-extrabold text-emerald-700">{item.bestAtsScore}</div>
                    <div className="text-[10px] font-semibold uppercase text-slate-400">Best ATS</div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 mt-4 pt-4 border-t border-slate-100 text-center">
                <div>
                  <div className="text-sm font-bold text-slate-900">{item.educationCount}</div>
                  <div className="text-[10px] text-slate-500">Edu</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{item.experienceCount}</div>
                  <div className="text-[10px] text-slate-500">Exp</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{item.projectCount}</div>
                  <div className="text-[10px] text-slate-500">Proj</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{item.skillCount}</div>
                  <div className="text-[10px] text-slate-500">Skills</div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                <Link to={`/builder/${item.id}`} className="btn-primary !py-1.5 !px-3 !text-xs flex-1">
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(item)}
                  disabled={downloadingId === item.id}
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  {downloadingId === item.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  PDF
                </button>
                <Link
                  to={`/ats-checker?resumeId=${item.id}`}
                  className="btn-secondary !py-1.5 !px-2.5 !text-xs"
                  title="Run ATS Check"
                >
                  <Gauge className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to={`/job-matcher?resumeId=${item.id}`}
                  className="btn-secondary !py-1.5 !px-2.5 !text-xs"
                  title="Match Job Description"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="inline-flex items-center justify-center rounded-[0.625rem] border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 px-2.5 py-1.5 transition cursor-pointer"
                  title="Delete Resume"
                  aria-label={`Delete ${item.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Resume"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This removes the resume and all its education, experience, project, skill, and certification records from SQLite.`}
        confirmLabel="Delete Resume"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
