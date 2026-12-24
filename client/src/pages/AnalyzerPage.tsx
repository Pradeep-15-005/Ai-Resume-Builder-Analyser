import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSearch,
  History,
  Lightbulb,
  Loader2,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { api } from '../services/api';
import type {
  AiAnalysisResult,
  AnalysisHistoryItem,
  AtsResult,
  ResumeListItem,
} from '../types';
import {
  CircularProgress,
  FileDropzone,
  PrivacyNoticeBanner,
  StatusBadge,
} from '../components/ui/Common';
import { formatRelativeDate } from '../utils/resumeDefaults';
import { useToast } from '../hooks/useToast';

export function AnalyzerPage() {
  const [savedResumes, setSavedResumes] = useState<ResumeListItem[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [uploadedName, setUploadedName] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<{
    sourceName: string;
    aiAnalysis: AiAnalysisResult;
    ats: AtsResult;
    disclaimer: string;
  } | null>(null);
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);
  const { showToast } = useToast();

  const loadHistory = () => {
    api
      .listAnalysisHistory(20)
      .then((res) => setHistory(res.history))
      .catch(() => {});
  };

  useEffect(() => {
    api.listResumes().then((res) => setSavedResumes(res.resumes)).catch(() => {});
    loadHistory();
  }, []);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setAiError(null);
    setSelectedResumeId('');
    try {
      const res = await api.uploadResumeFile(file);
      setUploadedName(res.fileName);
      setExtractedText(res.text);
      showToast(`Extracted ${res.characterCount} characters from ${res.fileName}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'File extraction failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedResumeId && extractedText.trim().length < 40) {
      showToast('Upload a PDF/DOCX resume, select a saved resume, or paste at least 40 characters.', 'error');
      return;
    }
    setAnalyzing(true);
    setAiError(null);
    try {
      const res = await api.analyzeResume({
        resumeId: selectedResumeId || null,
        resumeText: selectedResumeId ? undefined : extractedText,
        sourceName: selectedResumeId
          ? savedResumes.find((r) => r.id === selectedResumeId)?.title || 'Saved Resume'
          : uploadedName || 'Pasted Resume',
      });
      setAnalysisResult({
        sourceName: res.sourceName,
        aiAnalysis: res.aiAnalysis,
        ats: res.ats,
        disclaimer: res.disclaimer,
      });
      loadHistory();
      showToast('AI resume analysis complete and saved to history.', 'success');
    } catch (err: any) {
      setAiError(err.message || 'AI analysis could not be completed.');
      showToast(err.message || 'AI analysis failed', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDeleteHistory = async (id: string) => {
    try {
      await api.deleteAnalysis(id);
      setHistory((prev) => prev.filter((h) => h.id !== id));
      showToast('Removed analysis report', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete report', 'error');
    }
  };

  const loadFromHistory = (item: AnalysisHistoryItem) => {
    if (item.result?.aiAnalysis && item.result?.ats) {
      setAnalysisResult({
        sourceName: item.sourceName,
        aiAnalysis: item.result.aiAnalysis,
        ats: item.result.ats,
        disclaimer:
          item.result.disclaimer ||
          'AI feedback is generated automatically and does not guarantee employment or ATS selection.',
      });
      setAiError(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-extrabold text-[#0f2544]">AI Resume Analyzer</h2>
        <p className="text-sm text-slate-500">
          Upload a PDF or DOCX resume (or pick a saved one) to extract text, review it, and generate
          structured AI feedback plus deterministic ATS checks.
        </p>
      </div>

      <PrivacyNoticeBanner compact />

      {/* Input Card */}
      <div className="card-surface p-5 sm:p-6 space-y-5">
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Upload PDF or DOCX Resume
            </label>
            <FileDropzone
              onFileSelected={handleFileUpload}
              uploading={uploading}
              selectedFileName={uploadedName}
            />
            {savedResumes.length > 0 && (
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Or select a saved resume from SQLite:
                </label>
                <select
                  className="input-field"
                  value={selectedResumeId}
                  onChange={(e) => {
                    setSelectedResumeId(e.target.value);
                    if (e.target.value) setUploadedName('');
                  }}
                >
                  <option value="">-- Use uploaded/pasted text --</option>
                  {savedResumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.fullName || 'Unnamed'})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-2 flex flex-col">
            <div className="flex items-center justify-between">
              <label htmlFor="extracted-text" className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Review Extracted Resume Text
              </label>
              {extractedText && (
                <span className="text-[11px] text-slate-400">{extractedText.length} chars</span>
              )}
            </div>
            <textarea
              id="extracted-text"
              rows={9}
              className="input-field font-mono text-xs flex-1"
              value={extractedText}
              onChange={(e) => {
                setExtractedText(e.target.value);
                if (selectedResumeId) setSelectedResumeId('');
              }}
              placeholder={
                selectedResumeId
                  ? 'A saved resume is selected. Its content will be sent directly from SQLite when you click Analyze.'
                  : 'Uploaded resume text will appear here for your review before analysis. You can also paste resume text directly.'
              }
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Temporary uploaded files are deleted automatically immediately after text extraction.
          </p>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing || uploading}
            className="btn-primary !px-6"
          >
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {analyzing ? 'Analyzing with AI...' : 'Analyze Resume with AI'}
          </button>
        </div>

        {aiError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-950">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">AI Analysis Unavailable</p>
              <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">{aiError}</p>
              <p className="text-xs text-amber-800 mt-1.5">
                Tip: You can still run deterministic 0–100 checks right now on the{' '}
                <a href="/ats-checker" className="font-semibold underline">
                  ATS Checker
                </a>{' '}
                page without an AI key.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Results Dashboard */}
      {analysisResult && (
        <div className="space-y-5">
          <div className="card-surface p-6 grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-3 flex justify-center">
              <CircularProgress
                value={analysisResult.ats.overallScore}
                label="Est. ATS"
                subtitle={analysisResult.ats.band}
              />
            </div>
            <div className="md:col-span-9 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-50 text-indigo-700 px-3 py-0.5 text-xs font-semibold">
                  {analysisResult.sourceName}
                </span>
                <span className="text-xs text-slate-400">
                  {analysisResult.ats.wordCount} words analyzed
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-[#0f2544]">Overall Assessment</h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {analysisResult.aiAnalysis.overallFeedback}
              </p>
              <p className="text-[11px] text-slate-500 italic">{analysisResult.disclaimer}</p>
            </div>
          </div>

          {/* Section-by-Section Cards */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { title: 'Professional Summary', data: analysisResult.aiAnalysis.summaryEvaluation },
              { title: 'Skills Evaluation', data: analysisResult.aiAnalysis.skillsEvaluation },
              { title: 'Education Review', data: analysisResult.aiAnalysis.educationReview },
              { title: 'Experience Review', data: analysisResult.aiAnalysis.experienceReview },
              { title: 'Projects Review', data: analysisResult.aiAnalysis.projectReview },
            ].map(({ title, data }) => (
              <div key={title} className="card-surface p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#0f2544]">{title}</h4>
                  <StatusBadge status={data.status} />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{data.feedback}</p>
              </div>
            ))}
          </div>

          {/* Strengths / Weaknesses / Missing Sections */}
          <div className="grid md:grid-cols-3 gap-4">
            <ListCard
              title="Strengths"
              items={analysisResult.aiAnalysis.strengths}
              icon={CheckCircle2}
              color="text-emerald-600"
              bg="bg-emerald-50/50 border-emerald-200/70"
              emptyText="No specific strengths listed."
            />
            <ListCard
              title="Weaknesses"
              items={analysisResult.aiAnalysis.weaknesses}
              icon={AlertCircle}
              color="text-amber-600"
              bg="bg-amber-50/50 border-amber-200/70"
              emptyText="No major weaknesses flagged."
            />
            <ListCard
              title="Missing Sections"
              items={analysisResult.aiAnalysis.missingSections}
              icon={FileSearch}
              color="text-rose-600"
              bg="bg-rose-50/50 border-rose-200/70"
              emptyText="All major sections appear present."
            />
          </div>

          {/* Weak Bullet Points */}
          {analysisResult.aiAnalysis.weakBulletPoints.length > 0 && (
            <div className="card-surface p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Wand2 className="w-4.5 h-4.5 text-indigo-600" />
                <h4 className="text-base font-bold text-[#0f2544]">Weak Bullet Points & Rewrites</h4>
              </div>
              <div className="space-y-3">
                {analysisResult.aiAnalysis.weakBulletPoints.map((wb, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5 text-xs">
                    <p className="text-rose-700 font-medium">
                      <span className="font-bold">Original:</span> {wb.original}
                    </p>
                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-800">Issue:</span> {wb.issue}
                    </p>
                    <p className="text-emerald-800">
                      <span className="font-bold">Suggested:</span> {wb.suggestion}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Grammar, Formatting, Action Verbs & Recommendations */}
          <div className="grid md:grid-cols-2 gap-4">
            <ListCard
              title="Grammar & Language Suggestions"
              items={analysisResult.aiAnalysis.grammarSuggestions}
              icon={Lightbulb}
              color="text-indigo-600"
              emptyText="No major grammar issues spotted."
            />
            <ListCard
              title="Formatting & Readability Suggestions"
              items={analysisResult.aiAnalysis.formattingSuggestions}
              icon={FileSearch}
              color="text-blue-600"
              emptyText="Formatting looks readable."
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <ListCard
              title="Recommended Improvements"
              items={analysisResult.aiAnalysis.recommendations}
              icon={Sparkles}
              color="text-violet-600"
              emptyText="No additional recommendations."
            />
            <div className="card-surface p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#0f2544]">Suggested Action Verbs</h4>
              {analysisResult.aiAnalysis.actionVerbSuggestions.length ? (
                <div className="flex flex-wrap gap-2">
                  {analysisResult.aiAnalysis.actionVerbSuggestions.map((verb) => (
                    <span
                      key={verb}
                      className="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700"
                    >
                      {verb}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No extra action verbs suggested.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Saved Analysis History */}
      <div className="card-surface overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <History className="w-4.5 h-4.5 text-indigo-600" />
          <h3 className="text-base font-bold text-[#0f2544]">Analysis History</h3>
        </div>
        {history.filter((h) => h.analysisType === 'full-analysis').length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No full AI analysis reports saved yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {history
              .filter((h) => h.analysisType === 'full-analysis')
              .map((item) => (
                <div
                  key={item.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 transition"
                >
                  <button
                    type="button"
                    onClick={() => loadFromHistory(item)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.sourceName}</p>
                    <p className="text-xs text-slate-500">
                      {formatRelativeDate(item.createdAt)} · {item.extractedTextLength} chars
                    </p>
                  </button>
                  <div className="flex items-center gap-3 shrink-0">
                    {item.atsScore !== null && (
                      <span className="rounded-full bg-indigo-50 text-indigo-700 px-2.5 py-0.5 text-xs font-bold">
                        {item.atsScore}/100
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteHistory(item.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      aria-label="Delete analysis report"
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

function ListCard({
  title,
  items,
  icon: Icon,
  color,
  bg = '',
  emptyText,
}: {
  title: string;
  items: string[];
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bg?: string;
  emptyText: string;
}) {
  return (
    <div className={`card-surface p-5 space-y-2.5 ${bg}`}>
      <h4 className="text-sm font-bold text-[#0f2544] flex items-center gap-2">
        <Icon className={`w-4 h-4 ${color}`} />
        {title}
      </h4>
      {items.length ? (
        <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
          {items.map((item, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-slate-400 select-none">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-slate-500">{emptyText}</p>
      )}
    </div>
  );
}
