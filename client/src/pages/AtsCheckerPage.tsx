import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Gauge, Info, Loader2, Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../services/api';
import type { AtsResult, ResumeListItem } from '../types';
import { CircularProgress, FileDropzone } from '../components/ui/Common';
import { useToast } from '../hooks/useToast';

export function AtsCheckerPage() {
  const [searchParams] = useSearchParams();
  const [savedResumes, setSavedResumes] = useState<ResumeListItem[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState(searchParams.get('resumeId') || '');
  const [uploadedName, setUploadedName] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [result, setResult] = useState<{ sourceName: string; ats: AtsResult } | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    api.listResumes().then((res) => setSavedResumes(res.resumes)).catch(() => {});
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

  const handleCheckAts = async () => {
    if (!selectedResumeId && resumeText.trim().length < 30) {
      showToast('Select a saved resume, upload a PDF/DOCX, or paste at least 30 characters.', 'error');
      return;
    }
    setScoring(true);
    try {
      const res = await api.calculateAts({
        resumeId: selectedResumeId || null,
        resumeText: selectedResumeId ? undefined : resumeText,
        sourceName: selectedResumeId
          ? savedResumes.find((r) => r.id === selectedResumeId)?.title || 'Saved Resume'
          : uploadedName || 'Pasted Resume',
        jobDescription,
      });
      setResult({ sourceName: res.sourceName, ats: res.ats });
      showToast(`Estimated ATS score calculated: ${res.ats.overallScore}/100`, 'success');
    } catch (err: any) {
      showToast(err.message || 'ATS scoring failed', 'error');
    } finally {
      setScoring(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#0f2544]">ATS Compatibility Checker</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Transparent 0–100 compatibility scoring powered by 8 deterministic, measurable checks—works
          instantly with or without an AI API key.
        </p>
      </div>

      {/* Input Section */}
      <div className="card-surface p-5 sm:p-6 space-y-5">
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Select Saved Resume or Upload
            </label>
            <select
              className="input-field"
              value={selectedResumeId}
              onChange={(e) => {
                setSelectedResumeId(e.target.value);
                if (e.target.value) setUploadedName('');
              }}
            >
              <option value="">-- Upload a PDF/DOCX or paste text --</option>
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
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="ats-resume-text" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Resume Text (Optional if saved resume selected)
              </label>
              <textarea
                id="ats-resume-text"
                rows={5}
                className="input-field font-mono text-xs"
                value={resumeText}
                onChange={(e) => {
                  setResumeText(e.target.value);
                  if (selectedResumeId) setSelectedResumeId('');
                }}
                placeholder="Paste resume text here or upload a file on the left..."
              />
            </div>
            <div>
              <label htmlFor="ats-jd" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Target Job Description (Optional — sharpens Keyword check)
              </label>
              <textarea
                id="ats-jd"
                rows={3}
                className="input-field text-xs"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste a job description to score keyword presence against it..."
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button type="button" onClick={handleCheckAts} disabled={scoring || uploading} className="btn-primary !px-6">
            {scoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gauge className="w-4 h-4" />}
            Calculate Estimated ATS Score
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-5">
          <div className="card-surface p-6 grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 flex justify-center">
              <CircularProgress
                value={result.ats.overallScore}
                size={168}
                strokeWidth={13}
                label="Out of 100"
                subtitle={result.ats.band}
              />
            </div>
            <div className="md:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#0f2544] text-white px-3 py-0.5 text-xs font-semibold">
                  {result.sourceName}
                </span>
                <span className="text-xs text-slate-500">{result.ats.wordCount} words</span>
                <span className="text-xs text-slate-500">
                  {result.ats.detectedSkills.length} recognized skills
                </span>
                <span className="text-xs text-slate-500">
                  {result.ats.actionVerbsFound.length} action verbs
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed flex gap-2.5">
                <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">How this score is calculated</p>
                  <p className="mt-0.5">{result.ats.methodology}</p>
                </div>
              </div>

              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-3 py-2">
                <strong>Disclaimer:</strong> {result.ats.disclaimer}
              </p>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="grid md:grid-cols-2 gap-4">
            {result.ats.categories.map((cat) => {
              const barColor =
                cat.percentage >= 80
                  ? 'bg-emerald-500'
                  : cat.percentage >= 60
                  ? 'bg-indigo-500'
                  : cat.percentage >= 40
                  ? 'bg-amber-500'
                  : 'bg-rose-500';
              return (
                <div key={cat.key} className="card-surface p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-bold text-[#0f2544]">{cat.label}</h4>
                    <span className="text-sm font-extrabold text-slate-900">
                      {cat.score} <span className="text-xs font-medium text-slate-400">/ {cat.maxScore}</span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {cat.details.map((d, i) => (
                      <li key={i} className="flex gap-1.5">
                        <span className="text-slate-400">•</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                  {cat.percentage < 100 && (
                    <p className="text-[11px] text-indigo-700 bg-indigo-50/70 rounded-lg px-2.5 py-1.5">
                      <strong>Tip:</strong> {cat.tip}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Strengths & Improvements */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="card-surface p-5 space-y-2.5 border-emerald-200/70 bg-emerald-50/30">
              <h4 className="text-sm font-bold text-[#0f2544] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Strengths
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {result.ats.strengths.map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-emerald-600">✓</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="card-surface p-5 space-y-2.5 border-indigo-200/70 bg-indigo-50/30">
              <h4 className="text-sm font-bold text-[#0f2544] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" /> Areas to Improve
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {result.ats.improvements.map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-indigo-600">→</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {result.ats.detectedSkills.length > 0 && (
            <div className="card-surface p-5 space-y-2.5">
              <h4 className="text-sm font-bold text-[#0f2544] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-600" /> Recognized Skill Keywords Detected
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {result.ats.detectedSkills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-800"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
