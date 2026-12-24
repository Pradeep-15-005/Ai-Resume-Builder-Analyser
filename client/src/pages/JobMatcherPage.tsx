import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  History,
  Loader2,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { api } from '../services/api';
import type { JobMatchHistoryItem, JobMatchResult, ResumeListItem } from '../types';
import {
  CircularProgress,
  FileDropzone,
  PrivacyNoticeBanner,
} from '../components/ui/Common';
import { formatRelativeDate } from '../utils/resumeDefaults';
import { useToast } from '../hooks/useToast';

export function JobMatcherPage() {
  const [searchParams] = useSearchParams();
  const [savedResumes, setSavedResumes] = useState<ResumeListItem[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState(searchParams.get('resumeId') || '');
  const [uploadedName, setUploadedName] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [includeAi, setIncludeAi] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [matching, setMatching] = useState(false);
  const [result, setResult] = useState<JobMatchResult | null>(null);
  const [history, setHistory] = useState<JobMatchHistoryItem[]>([]);
  const { showToast } = useToast();

  const loadHistory = () => {
    api
      .listJobMatchHistory(20)
      .then((res) => setHistory(res.history))
      .catch(() => {});
  };

  useEffect(() => {
    api.listResumes().then((res) => setSavedResumes(res.resumes)).catch(() => {});
    loadHistory();
  }, []);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setSelectedResumeId('');
    try {
      const res = await api.uploadResumeFile(file);
      setUploadedName(res.fileName);
      setResumeText(res.text);
      showToast(`Extracted text from ${res.fileName}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleMatch = async () => {
    if (!selectedResumeId && resumeText.trim().length < 30) {
      showToast('Select a saved resume, upload a PDF/DOCX, or paste resume text.', 'error');
      return;
    }
    if (jobDescription.trim().length < 40) {
      showToast('Please paste a job description (at least 40 characters).', 'error');
      return;
    }
    setMatching(true);
    try {
      const res = await api.matchJobDescription({
        resumeId: selectedResumeId || null,
        resumeText: selectedResumeId ? undefined : resumeText,
        resumeLabel: selectedResumeId
          ? savedResumes.find((r) => r.id === selectedResumeId)?.title || 'Saved Resume'
          : uploadedName || 'Pasted Resume',
        jobDescription,
        includeAi,
      });
      setResult(res);
      loadHistory();
      if (res.aiWarning) {
        showToast('Deterministic match calculated. AI tailoring insights unavailable right now.', 'info');
      } else {
        showToast(`Job match analyzed: ${res.matchPercentage}% estimated alignment.`, 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'Job match failed', 'error');
    } finally {
      setMatching(false);
    }
  };

  const handleDeleteHistory = async (id: string) => {
    try {
      await api.deleteJobMatch(id);
      setHistory((prev) => prev.filter((h) => h.id !== id));
      showToast('Removed job match record', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete record', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#0f2544]">Job Description Matcher</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Compare your resume honestly against any job description. We never recommend inventing
          skills or experience you don&apos;t genuinely have.
        </p>
      </div>

      <PrivacyNoticeBanner compact />

      <div className="card-surface p-5 sm:p-6 space-y-5">
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Resume Source
            </label>
            <select
              className="input-field"
              value={selectedResumeId}
              onChange={(e) => {
                setSelectedResumeId(e.target.value);
                if (e.target.value) setUploadedName('');
              }}
            >
              <option value="">-- Upload PDF/DOCX or paste text --</option>
              {savedResumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.fullName || 'Unnamed'})
                </option>
              ))}
            </select>
            <FileDropzone
              onFileSelected={handleFileUpload}
              uploading={uploading}
              selectedFileName={uploadedName}
            />
            {!selectedResumeId && (
              <textarea
                rows={4}
                className="input-field font-mono text-xs"
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Or paste resume text here..."
              />
            )}
          </div>

          <div className="space-y-3 flex flex-col">
            <label htmlFor="jd-text" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              2. Paste Target Job Description
            </label>
            <textarea
              id="jd-text"
              rows={11}
              className="input-field text-xs sm:text-sm flex-1"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the full job title, responsibilities, required skills, and qualifications..."
            />
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAi}
                onChange={(e) => setIncludeAi(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Include AI tailoring suggestions (uses configured backend AI provider)
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button type="button" onClick={handleMatch} disabled={matching || uploading} className="btn-primary !px-6">
            {matching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Briefcase className="w-4 h-4" />}
            {matching ? 'Analyzing Match...' : 'Analyze Match'}
          </button>
        </div>
      </div>

      {/* Result Report */}
      {result && (
        <div className="space-y-5">
          <div className="card-surface p-6 grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 flex justify-center">
              <CircularProgress
                value={result.matchPercentage}
                size={156}
                strokeWidth={12}
                label="Est. Match"
                subtitle={result.jobTitle}
              />
            </div>
            <div className="md:col-span-8 space-y-3">
              <h3 className="text-lg font-extrabold text-[#0f2544]">
                Match Report: {result.jobTitle}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">{result.methodology}</p>
              <div className="flex flex-wrap gap-3 text-xs font-semibold">
                <span className="rounded-lg bg-emerald-50 text-emerald-700 px-3 py-1.5">
                  {result.matchingSkills.length} / {result.totalSkillsInJd} skills matched
                </span>
                <span className="rounded-lg bg-indigo-50 text-indigo-700 px-3 py-1.5">
                  {result.matchingKeywords.length} / {result.totalKeywordsInJd} keywords matched
                </span>
              </div>
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-3 py-2">
                {result.disclaimer}
              </p>
              {selectedResumeId && (
                <Link to={`/builder/${selectedResumeId}`} className="btn-secondary !py-1.5 !px-3 !text-xs">
                  Open Resume in Builder to Edit
                </Link>
              )}
            </div>
          </div>

          {result.aiWarning && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">AI Tailoring Insights Skipped</p>
                <p className="mt-0.5">{result.aiWarning.message}</p>
              </div>
            </div>
          )}

          {/* Skills Comparison */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="card-surface p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#0f2544] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Matching Skills
              </h4>
              {result.matchingSkills.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {result.matchingSkills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No recognized JD skills overlapped with the resume text.</p>
              )}
            </div>
            <div className="card-surface p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#0f2544] flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-500" /> Missing Skills (Add only if truly known)
              </h4>
              {result.missingSkills.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {result.missingSkills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-emerald-700 font-medium">All recognized JD skills were found in your resume.</p>
              )}
            </div>
          </div>

          {/* Keywords & Relevant Experience */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="card-surface p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#0f2544]">Missing Recurring Keywords</h4>
              {result.missingKeywords.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {result.missingKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-medium text-amber-800"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No missing recurring domain keywords detected.</p>
              )}
            </div>

            <div className="card-surface p-5 space-y-2.5">
              <h4 className="text-sm font-bold text-[#0f2544]">Relevant Resume Lines</h4>
              {result.relevantExperience.length ? (
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {result.relevantExperience.map((line, i) => (
                    <li key={i} className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2">
                      {line}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No lines matched two or more JD terms directly.</p>
              )}
            </div>
          </div>

          {/* AI Tailoring Insights */}
          {result.aiInsights && (
            <div className="card-surface p-6 space-y-4 border-indigo-200/80 bg-indigo-50/25">
              <h4 className="text-base font-bold text-[#0f2544] flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-indigo-600" /> AI Honest Tailoring Guidance
              </h4>
              {result.aiInsights.summary && (
                <p className="text-sm text-slate-700 leading-relaxed">{result.aiInsights.summary}</p>
              )}
              {result.aiInsights.matchingExperienceHighlights.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1.5">
                    Existing Highlights to Emphasize
                  </h5>
                  <ul className="list-disc ml-5 text-xs text-slate-700 space-y-1">
                    {result.aiInsights.matchingExperienceHighlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}
              {result.aiInsights.tailoringSuggestions.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1.5">
                    Wording & Tailoring Suggestions
                  </h5>
                  <ul className="list-disc ml-5 text-xs text-slate-700 space-y-1">
                    {result.aiInsights.tailoringSuggestions.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {result.aiInsights.honestGapsNote && (
                <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl p-3">
                  <strong>Honest Skill Gaps Note:</strong> {result.aiInsights.honestGapsNote}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* History */}
      <div className="card-surface overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <History className="w-4.5 h-4.5 text-indigo-600" />
          <h3 className="text-base font-bold text-[#0f2544]">Recent Job Match History</h3>
        </div>
        {history.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No job matches saved yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {history.map((item) => (
              <div
                key={item.id}
                className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 transition"
              >
                <button
                  type="button"
                  onClick={() => {
                    setResult(item.result);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {item.jobTitle || 'Target Role'} — {item.resumeLabel}
                  </p>
                  <p className="text-xs text-slate-500">{formatRelativeDate(item.createdAt)}</p>
                </button>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="rounded-full bg-violet-50 text-violet-700 px-2.5 py-0.5 text-xs font-bold">
                    {item.matchScore}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteHistory(item.id)}
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                    aria-label="Delete job match"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
