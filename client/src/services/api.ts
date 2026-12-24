import type {
  AiAnalysisResult,
  AnalysisHistoryItem,
  AtsResult,
  DashboardStats,
  JobMatchHistoryItem,
  JobMatchResult,
  ResumeData,
  ResumeListItem,
  SettingsStatus,
  TemplateId,
} from '../types';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };

  let res: Response;
  try {
    res = await fetch(path, { ...options, headers });
  } catch {
    throw new ApiError(
      'Cannot connect to the backend server. Make sure the server is running on port 5000.',
      0,
      'NETWORK_ERROR'
    );
  }

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let code = 'API_ERROR';
    if (contentType.includes('application/json')) {
      const data = await res.json().catch(() => null);
      if (data?.error) message = data.error;
      if (data?.code) code = data.code;
    }
    throw new ApiError(message, res.status, code);
  }

  return res.json() as Promise<T>;
}

async function requestBlob(path: string, options: RequestInit = {}): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(path, options);
  } catch {
    throw new ApiError(
      'Cannot connect to the backend server. Make sure the server is running on port 5000.',
      0,
      'NETWORK_ERROR'
    );
  }
  if (!res.ok) {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json().catch(() => null);
      throw new ApiError(data?.error || `PDF export failed (${res.status})`, res.status, data?.code);
    }
    throw new ApiError(`PDF export failed (${res.status})`, res.status);
  }
  return res.blob();
}

export const api = {
  // Dashboard & settings
  getDashboardStats: () => request<DashboardStats>('/api/dashboard/stats'),
  clearAllData: () => request<{ cleared: boolean }>('/api/dashboard/clear-data', { method: 'DELETE' }),
  getSettingsStatus: () => request<SettingsStatus>('/api/settings/status'),
  testAiConnection: () =>
    request<{ connected: boolean; provider: string; model: string }>('/api/settings/test-ai', {
      method: 'POST',
    }),

  // Resumes CRUD
  listResumes: () => request<{ resumes: ResumeListItem[] }>('/api/resumes'),
  getResume: (id: string) => request<{ resume: ResumeData }>(`/api/resumes/${encodeURIComponent(id)}`),
  createResume: (data: ResumeData) =>
    request<{ resume: ResumeData }>('/api/resumes', { method: 'POST', body: JSON.stringify(data) }),
  updateResume: (id: string, data: ResumeData) =>
    request<{ resume: ResumeData }>(`/api/resumes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  updateResumeTemplate: (id: string, template: TemplateId) =>
    request<{ resume: ResumeData }>(`/api/resumes/${encodeURIComponent(id)}/template`, {
      method: 'PATCH',
      body: JSON.stringify({ template }),
    }),
  deleteResume: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/resumes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // PDF Export
  downloadSavedResumePdf: (id: string, template?: TemplateId) => {
    const query = template ? `?template=${encodeURIComponent(template)}` : '';
    return requestBlob(`/api/resumes/${encodeURIComponent(id)}/pdf${query}`);
  },
  generateDraftResumePdf: (data: ResumeData, inline = false) =>
    requestBlob(`/api/resumes/preview-pdf?inline=${inline ? 'true' : 'false'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),

  // AI Assistance
  generateSummary: (payload: {
    resumeData: Partial<ResumeData>;
    targetRole?: string;
    tone?: 'professional' | 'concise' | 'impactful' | 'fresh-graduate';
  }) =>
    request<{ suggestions: string[]; notes: string }>('/api/ai/summary', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  enhanceContent: (payload: {
    section: 'experience' | 'project' | 'summary' | 'certification' | 'general';
    content: string;
    context?: Record<string, unknown>;
  }) =>
    request<{
      improvedText: string;
      bullets: string[];
      changesMade: string[];
      actionVerbsUsed: string[];
    }>('/api/ai/enhance', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  suggestSkills: (payload: { resumeData: Partial<ResumeData>; targetRole?: string }) =>
    request<{
      technical: string[];
      languages: string[];
      frameworks: string[];
      tools: string[];
      soft: string[];
      rationale: string;
    }>('/api/ai/skills-suggest', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Analysis, Upload, ATS & Job Matcher
  uploadResumeFile: (file: File) => {
    const formData = new FormData();
    formData.append('resume', file);
    return request<{
      fileName: string;
      fileType: string;
      fileSize: number;
      pageCount: number | null;
      text: string;
      characterCount: number;
    }>('/api/analysis/upload', {
      method: 'POST',
      body: formData,
    });
  },
  analyzeResume: (payload: { resumeId?: string | null; resumeText?: string; sourceName?: string }) =>
    request<{
      recordId: string;
      sourceName: string;
      createdAt: string;
      aiAnalysis: AiAnalysisResult;
      ats: AtsResult;
      disclaimer: string;
    }>('/api/analysis/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  calculateAts: (payload: {
    resumeId?: string | null;
    resumeText?: string;
    sourceName?: string;
    jobDescription?: string;
    saveHistory?: boolean;
  }) =>
    request<{
      recordId: string | null;
      sourceName: string;
      createdAt: string;
      ats: AtsResult;
    }>('/api/analysis/ats', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listAnalysisHistory: (limit = 30) =>
    request<{ history: AnalysisHistoryItem[] }>(`/api/analysis/history?limit=${limit}`),
  deleteAnalysis: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/analysis/history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  matchJobDescription: (payload: {
    resumeId?: string | null;
    resumeText?: string;
    resumeLabel?: string;
    jobDescription: string;
    includeAi?: boolean;
  }) =>
    request<JobMatchResult>('/api/analysis/job-match', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listJobMatchHistory: (limit = 30) =>
    request<{ history: JobMatchHistoryItem[] }>(`/api/analysis/job-match/history?limit=${limit}`),
  deleteJobMatch: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/analysis/job-match/history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
