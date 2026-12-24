import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Download, Loader2 } from 'lucide-react';
import { api, triggerBlobDownload } from '../services/api';
import type { ResumeData, ResumeListItem, TemplateId } from '../types';
import { SAMPLE_PREVIEW_RESUME, TEMPLATE_META } from '../utils/resumeDefaults';
import { ResumePreview } from '../components/resume/ResumePreview';
import { useToast } from '../hooks/useToast';

export function TemplatesPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('modern-professional');
  const [savedResumes, setSavedResumes] = useState<ResumeListItem[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>('');
  const [activeResume, setActiveResume] = useState<ResumeData>(SAMPLE_PREVIEW_RESUME);
  const [downloading, setDownloading] = useState(false);
  const [applying, setApplying] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .listResumes()
      .then((res) => setSavedResumes(res.resumes))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedResumeId) {
      setActiveResume({ ...SAMPLE_PREVIEW_RESUME, template: selectedTemplate });
      return;
    }
    api
      .getResume(selectedResumeId)
      .then((res) => setActiveResume({ ...res.resume, template: selectedTemplate }))
      .catch((err) => showToast(err.message || 'Failed to load resume', 'error'));
  }, [selectedResumeId, selectedTemplate, showToast]);

  const handleApplyToResume = async () => {
    if (!selectedResumeId) return;
    setApplying(true);
    try {
      await api.updateResumeTemplate(selectedResumeId, selectedTemplate);
      showToast('Template saved to selected resume.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update template', 'error');
    } finally {
      setApplying(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const payload = { ...activeResume, template: selectedTemplate };
      const blob = selectedResumeId
        ? await api.downloadSavedResumePdf(selectedResumeId, selectedTemplate)
        : await api.generateDraftResumePdf(payload, false);
      const safeName = (payload.personalInfo.fullName || 'resume').replace(/[^a-zA-Z0-9._-]+/g, '_');
      triggerBlobDownload(blob, `${safeName}_${selectedTemplate}.pdf`);
      showToast('PDF downloaded successfully.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to download PDF', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#0f2544]">Resume Templates</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Preview all four A4 templates with sample data or your own saved resume.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="input-field !w-auto !py-2 text-xs sm:text-sm font-medium"
            value={selectedResumeId}
            onChange={(e) => setSelectedResumeId(e.target.value)}
            aria-label="Choose resume to preview"
          >
            <option value="">Sample Placeholder Data</option>
            {savedResumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>

          {selectedResumeId && (
            <button type="button" onClick={handleApplyToResume} disabled={applying} className="btn-secondary !py-2">
              {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Apply Template
            </button>
          )}

          <button type="button" onClick={handleDownloadPdf} disabled={downloading} className="btn-primary !py-2">
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download PDF
          </button>
        </div>
      </div>

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 grid sm:grid-cols-2 xl:grid-cols-1 gap-4">
          {TEMPLATE_META.map((tpl) => {
            const active = selectedTemplate === tpl.id;
            return (
              <div
                key={tpl.id}
                onClick={() => setSelectedTemplate(tpl.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTemplate(tpl.id);
                  }
                }}
                className={`card-surface p-5 cursor-pointer transition ${
                  active ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/30' : 'hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-600">
                      {tpl.bestFor}
                    </span>
                    <h3 className="text-base font-bold text-[#0f2544] mt-0.5">{tpl.name}</h3>
                  </div>
                  <div
                    className="w-6 h-6 rounded-full shrink-0 border-2 border-white shadow"
                    style={{ backgroundColor: tpl.accent }}
                  />
                </div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{tpl.description}</p>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    {active ? 'Selected' : 'Click to preview'}
                  </span>
                  <Link
                    to={
                      selectedResumeId
                        ? `/builder/${selectedResumeId}`
                        : `/builder?template=${tpl.id}`
                    }
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    Open in Builder <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="xl:col-span-7">
          {!selectedResumeId && (
            <div className="mb-2 text-xs text-slate-500 font-medium">
              Showing sample placeholder data — select one of your saved resumes above to preview real content.
            </div>
          )}
          <div className="rounded-2xl bg-slate-200/70 border border-slate-300/60 p-5 overflow-x-auto flex justify-center">
            <ResumePreview resume={{ ...activeResume, template: selectedTemplate }} scale={0.72} />
          </div>
        </div>
      </div>
    </div>
  );
}
