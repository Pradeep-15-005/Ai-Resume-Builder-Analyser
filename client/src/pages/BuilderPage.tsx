import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Award,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FolderGit2,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  User,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { api, triggerBlobDownload } from '../services/api';
import type { ResumeData, SkillsData, TemplateId } from '../types';
import {
  createEmptyResume,
  TEMPLATE_META,
} from '../utils/resumeDefaults';
import { ResumePreview } from '../components/resume/ResumePreview';
import { LoadingOverlay, Modal, PrivacyNoticeBanner } from '../components/ui/Common';
import { useToast } from '../hooks/useToast';

const STEPS = [
  { id: 1, title: 'Personal', icon: User },
  { id: 2, title: 'Education', icon: GraduationCap },
  { id: 3, title: 'Experience', icon: Briefcase },
  { id: 4, title: 'Projects', icon: FolderGit2 },
  { id: 5, title: 'Skills', icon: Wrench },
  { id: 6, title: 'Certifications', icon: Award },
  { id: 7, title: 'Generate & Export', icon: Sparkles },
];

const SKILL_GROUPS: { key: keyof SkillsData; label: string; placeholder: string }[] = [
  { key: 'languages', label: 'Programming Languages', placeholder: 'e.g., Python, TypeScript, Java' },
  { key: 'technical', label: 'Technical Skills', placeholder: 'e.g., REST APIs, Data Structures, DBMS' },
  { key: 'frameworks', label: 'Frameworks & Libraries', placeholder: 'e.g., React, Node.js, Tailwind CSS' },
  { key: 'tools', label: 'Tools & Platforms', placeholder: 'e.g., Git, Docker, Postman, SQLite' },
  { key: 'soft', label: 'Soft Skills', placeholder: 'e.g., Teamwork, Problem Solving, Communication' },
];

export function BuilderPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [resume, setResume] = useState<ResumeData>(() => {
    const empty = createEmptyResume();
    const tpl = searchParams.get('template') as TemplateId | null;
    if (tpl && TEMPLATE_META.some((t) => t.id === tpl)) {
      empty.template = tpl;
    }
    return empty;
  });
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Skill draft inputs
  const [skillInputs, setSkillInputs] = useState<Record<keyof SkillsData, string>>({
    technical: '',
    languages: '',
    frameworks: '',
    tools: '',
    soft: '',
  });

  // AI Summary Modal
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [summaryTargetRole, setSummaryTargetRole] = useState('');
  const [summaryTone, setSummaryTone] = useState<'professional' | 'concise' | 'impactful' | 'fresh-graduate'>('professional');
  const [summarySuggestions, setSummarySuggestions] = useState<string[]>([]);
  const [summaryNotes, setSummaryNotes] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  // AI Enhance Modal
  const [enhanceModal, setEnhanceModal] = useState<{
    open: boolean;
    section: 'experience' | 'project' | 'summary' | 'certification' | 'general';
    title: string;
    original: string;
    improved: string;
    changes: string[];
    verbs: string[];
    loading: boolean;
    onApply: (text: string) => void;
  }>({
    open: false,
    section: 'general',
    title: '',
    original: '',
    improved: '',
    changes: [],
    verbs: [],
    loading: false,
    onApply: () => {},
  });

  // AI Skill Suggestions state (clearly separated from confirmed skills)
  const [skillRole, setSkillRole] = useState('');
  const [suggestedSkills, setSuggestedSkills] = useState<
    (SkillsData & { rationale: string }) | null
  >(null);
  const [skillsLoading, setSkillsLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getResume(id)
      .then((res) => setResume(res.resume))
      .catch((err) => {
        showToast(err.message || 'Could not load resume', 'error');
        navigate('/saved');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, showToast]);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    };
  }, [pdfPreviewUrl]);

  const validateBasics = (): boolean => {
    const next: Record<string, string> = {};
    if (!resume.title.trim()) next.title = 'Resume title is required.';
    if (!resume.personalInfo.fullName.trim()) next.fullName = 'Full name is required.';
    if (
      resume.personalInfo.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resume.personalInfo.email.trim())
    ) {
      next.email = 'Please enter a valid email address.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setStep(1);
      showToast('Please fix the required fields in Step 1 (Personal Information).', 'error');
      return false;
    }
    return true;
  };

  const handleSave = async (): Promise<ResumeData | null> => {
    if (!validateBasics()) return null;
    setSaving(true);
    try {
      let saved: ResumeData;
      if (resume.id) {
        const res = await api.updateResume(resume.id, resume);
        saved = res.resume;
        showToast('Resume updated in SQLite.', 'success');
      } else {
        const res = await api.createResume(resume);
        saved = res.resume;
        showToast('Resume saved to SQLite.', 'success');
        if (saved.id) navigate(`/builder/${saved.id}`, { replace: true });
      }
      setResume(saved);
      return saved;
    } catch (err: any) {
      showToast(err.message || 'Failed to save resume', 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!validateBasics()) return;
    setDownloading(true);
    try {
      const blob = await api.generateDraftResumePdf(resume, false);
      const safeName = (resume.personalInfo.fullName || resume.title || 'resume').replace(
        /[^a-zA-Z0-9._-]+/g,
        '_'
      );
      triggerBlobDownload(blob, `${safeName}.pdf`);
      showToast('A4 PDF exported successfully.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to export PDF', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handleOpenPdfPreview = async () => {
    if (!validateBasics()) return;
    setPdfLoading(true);
    setPreviewOpen(true);
    try {
      const blob = await api.generateDraftResumePdf(resume, true);
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
      const url = URL.createObjectURL(blob);
      setPdfPreviewUrl(url);
    } catch (err: any) {
      showToast(err.message || 'Could not generate PDF preview', 'error');
      setPreviewOpen(false);
    } finally {
      setPdfLoading(false);
    }
  };

  // AI handlers
  const handleGenerateSummary = async () => {
    setSummaryLoading(true);
    try {
      const res = await api.generateSummary({
        resumeData: resume,
        targetRole: summaryTargetRole,
        tone: summaryTone,
      });
      setSummarySuggestions(res.suggestions);
      setSummaryNotes(res.notes);
    } catch (err: any) {
      showToast(err.message || 'AI summary generation failed', 'error');
    } finally {
      setSummaryLoading(false);
    }
  };

  const runEnhance = async ({
    section,
    title,
    content,
    context,
    onApply,
  }: {
    section: 'experience' | 'project' | 'summary' | 'certification' | 'general';
    title: string;
    content: string;
    context?: Record<string, unknown>;
    onApply: (text: string) => void;
  }) => {
    if (!content.trim() || content.trim().length < 5) {
      showToast('Please enter at least a short description before asking AI to improve it.', 'info');
      return;
    }
    setEnhanceModal({
      open: true,
      section,
      title,
      original: content,
      improved: '',
      changes: [],
      verbs: [],
      loading: true,
      onApply,
    });
    try {
      const res = await api.enhanceContent({ section, content, context });
      const formatted = res.bullets && res.bullets.length > 0 && section !== 'summary'
        ? res.bullets.join('\n')
        : res.improvedText;
      setEnhanceModal((prev) => ({
        ...prev,
        improved: formatted,
        changes: res.changesMade || [],
        verbs: res.actionVerbsUsed || [],
        loading: false,
      }));
    } catch (err: any) {
      showToast(err.message || 'AI enhancement failed', 'error');
      setEnhanceModal((prev) => ({ ...prev, open: false, loading: false }));
    }
  };

  const handleSuggestSkills = async () => {
    setSkillsLoading(true);
    try {
      const res = await api.suggestSkills({ resumeData: resume, targetRole: skillRole });
      setSuggestedSkills(res);
    } catch (err: any) {
      showToast(err.message || 'AI skill suggestions failed', 'error');
    } finally {
      setSkillsLoading(false);
    }
  };

  const addSkill = (cat: keyof SkillsData, rawValue?: string) => {
    const input = rawValue !== undefined ? rawValue : skillInputs[cat];
    const items = input
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!items.length) return;

    setResume((prev) => {
      const existing = prev.skills[cat];
      const lowerSet = new Set(existing.map((e) => e.toLowerCase()));
      const additions = items.filter((item) => !lowerSet.has(item.toLowerCase()));
      if (!additions.length) return prev;
      return {
        ...prev,
        skills: {
          ...prev.skills,
          [cat]: [...existing, ...additions],
        },
      };
    });

    if (rawValue === undefined) {
      setSkillInputs((prev) => ({ ...prev, [cat]: '' }));
    }
  };

  const removeSkill = (cat: keyof SkillsData, skill: string) => {
    setResume((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        [cat]: prev.skills[cat].filter((s) => s !== skill),
      },
    }));
  };

  const completionPct = useMemo(() => {
    let score = 0;
    if (resume.personalInfo.fullName) score += 15;
    if (resume.personalInfo.email && resume.personalInfo.phone) score += 10;
    if (resume.personalInfo.summary) score += 15;
    if (resume.education.some((e) => e.degree && e.institution)) score += 15;
    if (resume.experience.some((e) => e.jobTitle && e.company)) score += 15;
    if (resume.projects.some((p) => p.title && p.description)) score += 15;
    const totalSkills = Object.values(resume.skills).flat().length;
    if (totalSkills >= 4) score += 10;
    if (resume.certifications.some((c) => c.name)) score += 5;
    return score;
  }, [resume]);

  if (loading) return <LoadingOverlay message="Loading resume from SQLite..." />;

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="card-surface p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="resume-title" className="sr-only">
              Resume Title
            </label>
            <input
              id="resume-title"
              type="text"
              value={resume.title}
              onChange={(e) => {
                setResume((prev) => ({ ...prev, title: e.target.value }));
                if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="Resume Title (e.g., Full-Stack Developer Resume)"
              className={`input-field font-bold text-[#0f2544] !py-2 ${errors.title ? '!border-rose-400' : ''}`}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0f2544] to-[#6347f5] transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-slate-600">{completionPct}% complete</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onClick={handleSave} disabled={saving} className="btn-secondary !py-2 !px-3.5 !text-xs sm:!text-sm">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {resume.id ? 'Save Changes' : 'Save Resume'}
          </button>
          <button type="button" onClick={handleOpenPdfPreview} className="btn-secondary !py-2 !px-3.5 !text-xs sm:!text-sm">
            <Eye className="w-4 h-4" />
            PDF Preview
          </button>
          <button type="button" onClick={handleDownloadPdf} disabled={downloading} className="btn-primary !py-2 !px-4 !text-xs sm:!text-sm">
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download PDF
          </button>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap border transition cursor-pointer ${
                active
                  ? 'bg-[#0f2544] text-white border-[#0f2544] shadow-md'
                  : done
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>
                {s.id}. {s.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Split Workspace: Form + Live A4 Preview */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <div className="xl:col-span-6 card-surface p-5 sm:p-6 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#0f2544]">Step 1: Personal Information</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add clear, ATS-readable contact details and an optional target summary.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="fullName">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    className={`input-field ${errors.fullName ? '!border-rose-400' : ''}`}
                    value={resume.personalInfo.fullName}
                    onChange={(e) => {
                      setResume((p) => ({
                        ...p,
                        personalInfo: { ...p.personalInfo, fullName: e.target.value },
                      }));
                      if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                    }}
                    placeholder="e.g., Priya Nair"
                  />
                  {errors.fullName && <p className="text-xs text-rose-600 mt-1">{errors.fullName}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="email">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    className={`input-field ${errors.email ? '!border-rose-400' : ''}`}
                    value={resume.personalInfo.email}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        personalInfo: { ...p.personalInfo, email: e.target.value },
                      }))
                    }
                    placeholder="priya.nair@email.com"
                  />
                  {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="phone">
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    className="input-field"
                    value={resume.personalInfo.phone}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        personalInfo: { ...p.personalInfo, phone: e.target.value },
                      }))
                    }
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="location">
                    Location
                  </label>
                  <input
                    id="location"
                    type="text"
                    className="input-field"
                    value={resume.personalInfo.location}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        personalInfo: { ...p.personalInfo, location: e.target.value },
                      }))
                    }
                    placeholder="Bengaluru, India"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="linkedin">
                    LinkedIn URL
                  </label>
                  <input
                    id="linkedin"
                    type="text"
                    className="input-field"
                    value={resume.personalInfo.linkedin}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        personalInfo: { ...p.personalInfo, linkedin: e.target.value },
                      }))
                    }
                    placeholder="linkedin.com/in/yourprofile"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="github">
                    GitHub URL
                  </label>
                  <input
                    id="github"
                    type="text"
                    className="input-field"
                    value={resume.personalInfo.github}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        personalInfo: { ...p.personalInfo, github: e.target.value },
                      }))
                    }
                    placeholder="github.com/yourusername"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="portfolio">
                  Portfolio URL
                </label>
                <input
                  id="portfolio"
                  type="text"
                  className="input-field"
                  value={resume.personalInfo.portfolio}
                  onChange={(e) =>
                    setResume((p) => ({
                      ...p,
                      personalInfo: { ...p.personalInfo, portfolio: e.target.value },
                    }))
                  }
                  placeholder="https://yourportfolio.dev"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold text-slate-700" htmlFor="summary">
                    Professional Summary
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn-ai !py-1 !px-2.5 !text-xs"
                      onClick={() => {
                        setSummaryModalOpen(true);
                        if (!summarySuggestions.length) setSummaryNotes('');
                      }}
                    >
                      <Sparkles className="w-3.5 h-3.5" /> AI Generate
                    </button>
                    {resume.personalInfo.summary.trim().length >= 5 && (
                      <button
                        type="button"
                        className="btn-ai !py-1 !px-2.5 !text-xs"
                        onClick={() =>
                          runEnhance({
                            section: 'summary',
                            title: 'Improve Professional Summary',
                            content: resume.personalInfo.summary,
                            onApply: (text) =>
                              setResume((p) => ({
                                ...p,
                                personalInfo: { ...p.personalInfo, summary: text },
                              })),
                          })
                        }
                      >
                        <Wand2 className="w-3.5 h-3.5" /> Polish
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  id="summary"
                  rows={4}
                  className="input-field"
                  value={resume.personalInfo.summary}
                  onChange={(e) =>
                    setResume((p) => ({
                      ...p,
                      personalInfo: { ...p.personalInfo, summary: e.target.value },
                    }))
                  }
                  placeholder="Write a concise 2–3 sentence summary, or fill in your education/projects first and use AI Generate."
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0f2544]">Step 2: Education</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Add one or more degrees or diplomas.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setResume((p) => ({
                      ...p,
                      education: [
                        ...p.education,
                        { degree: '', institution: '', graduationYear: '', grade: '', coursework: '' },
                      ],
                    }))
                  }
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Education
                </button>
              </div>

              {resume.education.map((edu, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Education #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setResume((p) => ({
                          ...p,
                          education: p.education.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                      aria-label="Remove education"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Degree (e.g., B.Tech in CSE)"
                      value={edu.degree}
                      onChange={(e) =>
                        setResume((p) => {
                          const list = [...p.education];
                          list[idx] = { ...list[idx], degree: e.target.value };
                          return { ...p, education: list };
                        })
                      }
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="College / University"
                      value={edu.institution}
                      onChange={(e) =>
                        setResume((p) => {
                          const list = [...p.education];
                          list[idx] = { ...list[idx], institution: e.target.value };
                          return { ...p, education: list };
                        })
                      }
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Graduation Year (e.g., 2026)"
                      value={edu.graduationYear}
                      onChange={(e) =>
                        setResume((p) => {
                          const list = [...p.education];
                          list[idx] = { ...list[idx], graduationYear: e.target.value };
                          return { ...p, education: list };
                        })
                      }
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="CGPA / Percentage (e.g., 8.6 / 10)"
                      value={edu.grade}
                      onChange={(e) =>
                        setResume((p) => {
                          const list = [...p.education];
                          list[idx] = { ...list[idx], grade: e.target.value };
                          return { ...p, education: list };
                        })
                      }
                    />
                  </div>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Relevant Coursework (optional)"
                    value={edu.coursework}
                    onChange={(e) =>
                      setResume((p) => {
                        const list = [...p.education];
                        list[idx] = { ...list[idx], coursework: e.target.value };
                        return { ...p, education: list };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0f2544]">Step 3: Experience</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Add internships, jobs, or volunteer roles. Leave empty if you&apos;re a fresh graduate.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setResume((p) => ({
                      ...p,
                      experience: [
                        ...p.experience,
                        { jobTitle: '', company: '', location: '', duration: '', responsibilities: '', achievements: '' },
                      ],
                    }))
                  }
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Experience
                </button>
              </div>

              {resume.experience.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  No work experience added yet. Click &ldquo;Add Experience&rdquo; to include internships or jobs, or proceed to Projects.
                </div>
              ) : (
                resume.experience.map((exp, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Experience #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setResume((p) => ({
                            ...p,
                            experience: p.experience.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                        aria-label="Remove experience"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Job Title (e.g., Software Intern)"
                        value={exp.jobTitle}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.experience];
                            list[idx] = { ...list[idx], jobTitle: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                      />
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Company Name"
                        value={exp.company}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.experience];
                            list[idx] = { ...list[idx], company: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                      />
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Duration (e.g., May 2025 – Jul 2025)"
                        value={exp.duration}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.experience];
                            list[idx] = { ...list[idx], duration: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                      />
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Location (optional)"
                        value={exp.location}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.experience];
                            list[idx] = { ...list[idx], location: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-700">
                          Responsibilities (one bullet per line)
                        </label>
                        <button
                          type="button"
                          className="btn-ai !py-1 !px-2.5 !text-xs"
                          onClick={() =>
                            runEnhance({
                              section: 'experience',
                              title: `Enhance Experience: ${exp.jobTitle || 'Role'}`,
                              content: exp.responsibilities,
                              context: { jobTitle: exp.jobTitle, company: exp.company },
                              onApply: (text) =>
                                setResume((p) => {
                                  const list = [...p.experience];
                                  list[idx] = { ...list[idx], responsibilities: text };
                                  return { ...p, experience: list };
                                }),
                            })
                          }
                        >
                          <Wand2 className="w-3.5 h-3.5" /> AI Enhance
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        className="input-field"
                        placeholder="Describe what you actually built or worked on..."
                        value={exp.responsibilities}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.experience];
                            list[idx] = { ...list[idx], responsibilities: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Key Achievements (optional — real metrics only)
                      </label>
                      <textarea
                        rows={2}
                        className="input-field"
                        placeholder="Add measurable outcomes you actually achieved..."
                        value={exp.achievements}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.experience];
                            list[idx] = { ...list[idx], achievements: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0f2544]">Step 4: Projects</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Highlight academic, personal, or hackathon builds.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setResume((p) => ({
                      ...p,
                      projects: [
                        ...p.projects,
                        { title: '', role: '', technologies: '', description: '', achievements: '', link: '' },
                      ],
                    }))
                  }
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Project
                </button>
              </div>

              {resume.projects.map((proj, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Project #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setResume((p) => ({
                          ...p,
                          projects: p.projects.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                      aria-label="Remove project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Project Title"
                      value={proj.title}
                      onChange={(e) =>
                        setResume((p) => {
                          const list = [...p.projects];
                          list[idx] = { ...list[idx], title: e.target.value };
                          return { ...p, projects: list };
                        })
                      }
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Your Role (e.g., Full-Stack Developer)"
                      value={proj.role}
                      onChange={(e) =>
                        setResume((p) => {
                          const list = [...p.projects];
                          list[idx] = { ...list[idx], role: e.target.value };
                          return { ...p, projects: list };
                        })
                      }
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Technologies Used (e.g., React, Node.js, SQLite)"
                      value={proj.technologies}
                      onChange={(e) =>
                        setResume((p) => {
                          const list = [...p.projects];
                          list[idx] = { ...list[idx], technologies: e.target.value };
                          return { ...p, projects: list };
                        })
                      }
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="GitHub / Live Demo Link (optional)"
                      value={proj.link}
                      onChange={(e) =>
                        setResume((p) => {
                          const list = [...p.projects];
                          list[idx] = { ...list[idx], link: e.target.value };
                          return { ...p, projects: list };
                        })
                      }
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Project Description (one bullet per line)
                      </label>
                      <button
                        type="button"
                        className="btn-ai !py-1 !px-2.5 !text-xs"
                        onClick={() =>
                          runEnhance({
                            section: 'project',
                            title: `Improve Project: ${proj.title || 'Project'}`,
                            content: proj.description,
                            context: { title: proj.title, technologies: proj.technologies, role: proj.role },
                            onApply: (text) =>
                              setResume((p) => {
                                const list = [...p.projects];
                                list[idx] = { ...list[idx], description: text };
                                return { ...p, projects: list };
                              }),
                          })
                        }
                      >
                        <Sparkles className="w-3.5 h-3.5" /> AI Improve
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      className="input-field"
                      placeholder="Explain what the project does and your actual contribution..."
                      value={proj.description}
                      onChange={(e) =>
                        setResume((p) => {
                          const list = [...p.projects];
                          list[idx] = { ...list[idx], description: e.target.value };
                          return { ...p, projects: list };
                        })
                      }
                    />
                  </div>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Key Achievement / Outcome (optional)"
                    value={proj.achievements}
                    onChange={(e) =>
                      setResume((p) => {
                        const list = [...p.projects];
                        list[idx] = { ...list[idx], achievements: e.target.value };
                        return { ...p, projects: list };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#0f2544]">Step 5: Skills</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Press Enter or click Add (comma-separated supported). Only confirm skills you truly know.
                </p>
              </div>

              {SKILL_GROUPS.map(({ key, label, placeholder }) => (
                <div key={key} className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">{label}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="input-field !py-2"
                      placeholder={placeholder}
                      value={skillInputs[key]}
                      onChange={(e) => setSkillInputs((p) => ({ ...p, [key]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill(key);
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => addSkill(key)}
                      className="btn-secondary !py-2 !px-3.5 shrink-0"
                    >
                      Add
                    </button>
                  </div>
                  {resume.skills[key].length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {resume.skills[key].map((sk) => (
                        <span
                          key={sk}
                          className="inline-flex items-center gap-1 rounded-full bg-[#0f2544]/8 border border-[#0f2544]/15 px-2.5 py-1 text-xs font-semibold text-[#0f2544]"
                        >
                          {sk}
                          <button
                            type="button"
                            onClick={() => removeSkill(key, sk)}
                            className="hover:text-rose-600 cursor-pointer"
                            aria-label={`Remove ${sk}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* AI Skill Suggestions panel — clearly distinguished */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-600" /> AI Skill Suggestions (Unconfirmed)
                    </h3>
                    <p className="text-[11px] text-indigo-800/80">
                      Click a suggested skill only if you actually have experience with it.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="input-field !py-1.5 !text-xs"
                    placeholder="Optional target role (e.g., Frontend Intern)"
                    value={skillRole}
                    onChange={(e) => setSkillRole(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={handleSuggestSkills}
                    disabled={skillsLoading}
                    className="btn-ai shrink-0"
                  >
                    {skillsLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Suggest Skills
                  </button>
                </div>

                {suggestedSkills && (
                  <div className="space-y-2.5 pt-2 border-t border-indigo-200/60">
                    {suggestedSkills.rationale && (
                      <p className="text-xs text-indigo-900 leading-relaxed">{suggestedSkills.rationale}</p>
                    )}
                    {SKILL_GROUPS.map(({ key, label }) => {
                      const suggestions = (suggestedSkills[key] || []).filter(
                        (s) => !resume.skills[key].some((e) => e.toLowerCase() === s.toLowerCase())
                      );
                      if (!suggestions.length) return null;
                      return (
                        <div key={key}>
                          <div className="text-[11px] font-bold text-indigo-800 mb-1">{label}</div>
                          <div className="flex flex-wrap gap-1.5">
                            {suggestions.map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => addSkill(key, s)}
                                className="inline-flex items-center gap-1 rounded-full bg-white border border-dashed border-indigo-400 px-2.5 py-0.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
                              >
                                <Plus className="w-3 h-3" /> {s}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0f2544]">Step 6: Certifications & Achievements</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Add certifications, awards, hackathons, or club activities.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setResume((p) => ({
                      ...p,
                      certifications: [
                        ...p.certifications,
                        { type: 'certification', name: '', issuer: '', year: '', details: '' },
                      ],
                    }))
                  }
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Entry
                </button>
              </div>

              {resume.certifications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  No certifications or achievements added yet. Click &ldquo;Add Entry&rdquo; to add one.
                </div>
              ) : (
                resume.certifications.map((cert, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <select
                        className="input-field !w-auto !py-1.5 !text-xs font-semibold"
                        value={cert.type}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.certifications];
                            list[idx] = {
                              ...list[idx],
                              type: e.target.value as 'certification' | 'achievement' | 'activity',
                            };
                            return { ...p, certifications: list };
                          })
                        }
                      >
                        <option value="certification">Certification</option>
                        <option value="achievement">Achievement / Award</option>
                        <option value="activity">Additional Activity</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setResume((p) => ({
                            ...p,
                            certifications: p.certifications.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                        aria-label="Remove entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Title / Certification Name"
                        value={cert.name}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.certifications];
                            list[idx] = { ...list[idx], name: e.target.value };
                            return { ...p, certifications: list };
                          })
                        }
                      />
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Issuing Organization"
                        value={cert.issuer}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.certifications];
                            list[idx] = { ...list[idx], issuer: e.target.value };
                            return { ...p, certifications: list };
                          })
                        }
                      />
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Year"
                        value={cert.year}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.certifications];
                            list[idx] = { ...list[idx], year: e.target.value };
                            return { ...p, certifications: list };
                          })
                        }
                      />
                      <input
                        type="text"
                        className="input-field sm:col-span-2"
                        placeholder="Details (optional)"
                        value={cert.details}
                        onChange={(e) =>
                          setResume((p) => {
                            const list = [...p.certifications];
                            list[idx] = { ...list[idx], details: e.target.value };
                            return { ...p, certifications: list };
                          })
                        }
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {step === 7 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#0f2544]">Step 7: Template, Review & Generate</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Switch templates live, generate or refine your summary with AI, save to SQLite, and export an A4 PDF.
                </p>
              </div>

              <PrivacyNoticeBanner compact />

              <div className="space-y-2.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Select Resume Template
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  {TEMPLATE_META.map((tpl) => {
                    const selected = resume.template === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setResume((p) => ({ ...p, template: tpl.id }))}
                        className={`text-left rounded-xl border p-3.5 transition cursor-pointer ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#0f2544]">{tpl.name}</span>
                          {selected && <Check className="w-4 h-4 text-indigo-600" />}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{tpl.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0f2544]">AI Content Actions</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-ai"
                    onClick={() => setSummaryModalOpen(true)}
                  >
                    <Sparkles className="w-4 h-4" /> Generate AI Summary
                  </button>
                  <button
                    type="button"
                    className="btn-ai"
                    onClick={() => {
                      setStep(5);
                      handleSuggestSkills();
                    }}
                  >
                    <Wand2 className="w-4 h-4" /> Suggest Skills
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button type="button" onClick={handleSave} disabled={saving} className="btn-secondary">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {resume.id ? 'Update Saved Resume' : 'Save to SQLite'}
                </button>
                <button type="button" onClick={handleOpenPdfPreview} className="btn-secondary">
                  <Eye className="w-4 h-4" /> Preview A4 PDF
                </button>
                <button type="button" onClick={handleDownloadPdf} disabled={downloading} className="btn-primary">
                  {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  Download A4 PDF
                </button>
              </div>
            </div>
          )}

          {/* Step Navigation Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="btn-secondary !py-2 !px-3.5"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <span className="text-xs font-medium text-slate-400">
              Step {step} of {STEPS.length}
            </span>
            {step < STEPS.length ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length, s + 1))}
                className="btn-primary !py-2 !px-4"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" onClick={handleSave} disabled={saving} className="btn-primary !py-2 !px-4">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Resume
              </button>
            )}
          </div>
        </div>

        {/* Live A4 Preview Column */}
        <div className="xl:col-span-6 space-y-3 xl:sticky xl:top-24">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Live A4 Preview
              </span>
              <select
                value={resume.template}
                onChange={(e) => setResume((p) => ({ ...p, template: e.target.value as TemplateId }))}
                className="input-field !w-auto !py-1 !px-2.5 !text-xs font-semibold"
                aria-label="Switch template"
              >
                {TEMPLATE_META.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <span className="text-[11px] text-slate-400">210mm × 297mm</span>
          </div>

          <div className="rounded-2xl bg-slate-200/70 border border-slate-300/60 p-4 overflow-x-auto max-h-[82vh] overflow-y-auto flex justify-center">
            <ResumePreview resume={resume} scale={0.62} />
          </div>
        </div>
      </div>

      {/* AI Summary Modal */}
      <Modal
        open={summaryModalOpen}
        title="AI Professional Summary Generator"
        onClose={() => setSummaryModalOpen(false)}
      >
        <div className="space-y-4">
          <PrivacyNoticeBanner compact />
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Role (optional)</label>
              <input
                type="text"
                className="input-field"
                value={summaryTargetRole}
                onChange={(e) => setSummaryTargetRole(e.target.value)}
                placeholder="e.g., Full-Stack Developer"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tone</label>
              <select
                className="input-field"
                value={summaryTone}
                onChange={(e) => setSummaryTone(e.target.value as any)}
              >
                <option value="professional">Professional</option>
                <option value="concise">Concise</option>
                <option value="impactful">Impactful</option>
                <option value="fresh-graduate">Fresh Graduate</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerateSummary}
            disabled={summaryLoading}
            className="btn-primary w-full"
          >
            {summaryLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : summarySuggestions.length ? (
              <RefreshCw className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {summarySuggestions.length ? 'Regenerate Suggestions' : 'Generate Summary Options'}
          </button>

          {summarySuggestions.length > 0 && (
            <div className="space-y-3 pt-2">
              {summaryNotes && <p className="text-xs text-slate-600 italic">{summaryNotes}</p>}
              {summarySuggestions.map((opt, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <p className="text-sm text-slate-800 leading-relaxed">{opt}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setResume((p) => ({
                        ...p,
                        personalInfo: { ...p.personalInfo, summary: opt },
                      }));
                      setSummaryModalOpen(false);
                      showToast('Summary applied! You can edit it freely before saving.', 'success');
                    }}
                    className="btn-secondary !py-1.5 !px-3 !text-xs"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Use This Summary
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* AI Content Enhance Modal */}
      <Modal
        open={enhanceModal.open}
        title={enhanceModal.title || 'AI Content Improver'}
        onClose={() => setEnhanceModal((prev) => ({ ...prev, open: false }))}
      >
        {enhanceModal.loading ? (
          <LoadingOverlay message="Improving wording while keeping all facts accurate..." />
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                Original Text
              </label>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 whitespace-pre-line">
                {enhanceModal.original}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-indigo-700 uppercase tracking-wider mb-1">
                AI-Improved Suggestion (Editable)
              </label>
              <textarea
                rows={5}
                className="input-field text-sm"
                value={enhanceModal.improved}
                onChange={(e) => setEnhanceModal((prev) => ({ ...prev, improved: e.target.value }))}
              />
            </div>
            {enhanceModal.verbs.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold text-slate-600">Action verbs used:</span>
                {enhanceModal.verbs.map((v) => (
                  <span key={v} className="rounded-full bg-indigo-50 text-indigo-700 px-2 py-0.5 font-medium">
                    {v}
                  </span>
                ))}
              </div>
            )}
            {enhanceModal.changes.length > 0 && (
              <ul className="list-disc ml-5 text-xs text-slate-600 space-y-1">
                {enhanceModal.changes.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            )}
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setEnhanceModal((prev) => ({ ...prev, open: false }))}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  enhanceModal.onApply(enhanceModal.improved);
                  setEnhanceModal((prev) => ({ ...prev, open: false }));
                  showToast('Improved content applied.', 'success');
                }}
              >
                <Check className="w-4 h-4" /> Apply Changes
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* PDF Preview Modal */}
      <Modal
        open={previewOpen}
        title="A4 PDF Preview"
        onClose={() => setPreviewOpen(false)}
        maxWidth="max-w-4xl"
      >
        {pdfLoading ? (
          <LoadingOverlay message="Generating A4 PDF document..." />
        ) : pdfPreviewUrl ? (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button type="button" onClick={handleDownloadPdf} className="btn-primary !py-2 !px-4">
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </div>
            <iframe
              src={pdfPreviewUrl}
              title="Resume PDF Preview"
              className="w-full h-[70vh] rounded-xl border border-slate-200 bg-slate-100"
            />
          </div>
        ) : (
          <p className="text-sm text-slate-500">Preview unavailable.</p>
        )}
      </Modal>
    </div>
  );
}
