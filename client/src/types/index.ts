export type TemplateId =
  | 'modern-professional'
  | 'minimal-ats'
  | 'software-developer'
  | 'fresh-graduate';

export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  summary: string;
}

export interface EducationItem {
  id?: string;
  degree: string;
  institution: string;
  graduationYear: string;
  grade: string;
  coursework: string;
}

export interface ExperienceItem {
  id?: string;
  jobTitle: string;
  company: string;
  location: string;
  duration: string;
  responsibilities: string;
  achievements: string;
}

export interface ProjectItem {
  id?: string;
  title: string;
  role: string;
  technologies: string;
  description: string;
  achievements: string;
  link: string;
}

export interface SkillsData {
  technical: string[];
  languages: string[];
  frameworks: string[];
  tools: string[];
  soft: string[];
}

export interface CertificationItem {
  id?: string;
  type: 'certification' | 'achievement' | 'activity';
  name: string;
  issuer: string;
  year: string;
  details: string;
}

export interface ResumeData {
  id?: string;
  title: string;
  template: TemplateId;
  personalInfo: PersonalInfo;
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: SkillsData;
  certifications: CertificationItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ResumeListItem {
  id: string;
  title: string;
  template: TemplateId;
  fullName: string;
  email: string;
  location: string;
  educationCount: number;
  experienceCount: number;
  projectCount: number;
  skillCount: number;
  bestAtsScore: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface AtsCategoryResult {
  key: string;
  label: string;
  score: number;
  maxScore: number;
  percentage: number;
  details: string[];
  tip: string;
}

export interface AtsResult {
  overallScore: number;
  band: string;
  wordCount: number;
  detectedSections: string[];
  missingSections: string[];
  detectedSkills: string[];
  actionVerbsFound: string[];
  quantifiedCount: number;
  categories: AtsCategoryResult[];
  strengths: string[];
  improvements: string[];
  methodology: string;
  disclaimer: string;
}

export type EvaluationStatus = 'strong' | 'good' | 'needs-improvement' | 'missing';

export interface SectionEvaluation {
  status: EvaluationStatus;
  feedback: string;
}

export interface AiAnalysisResult {
  overallFeedback: string;
  summaryEvaluation: SectionEvaluation;
  skillsEvaluation: SectionEvaluation;
  educationReview: SectionEvaluation;
  experienceReview: SectionEvaluation;
  projectReview: SectionEvaluation;
  strengths: string[];
  weaknesses: string[];
  missingSections: string[];
  grammarSuggestions: string[];
  formattingSuggestions: string[];
  weakBulletPoints: {
    original: string;
    issue: string;
    suggestion: string;
  }[];
  actionVerbSuggestions: string[];
  recommendations: string[];
}

export interface AnalysisHistoryItem {
  id: string;
  resumeId: string | null;
  sourceName: string;
  analysisType: 'full-analysis' | 'ats-check';
  atsScore: number | null;
  extractedTextLength: number;
  result: {
    ats?: AtsResult;
    aiAnalysis?: AiAnalysisResult;
    disclaimer?: string;
  };
  createdAt: string;
}

export interface JobMatchAiInsights {
  jobTitle: string;
  summary: string;
  matchingExperienceHighlights: string[];
  tailoringSuggestions: string[];
  honestGapsNote: string;
}

export interface JobMatchResult {
  recordId?: string;
  resumeLabel?: string;
  createdAt?: string;
  jobTitle: string;
  matchPercentage: number;
  matchingSkills: string[];
  missingSkills: string[];
  matchingKeywords: string[];
  missingKeywords: string[];
  relevantExperience: string[];
  totalSkillsInJd: number;
  totalKeywordsInJd: number;
  methodology: string;
  disclaimer: string;
  aiInsights: JobMatchAiInsights | null;
  aiWarning: { code: string; message: string } | null;
}

export interface JobMatchHistoryItem {
  id: string;
  resumeId: string | null;
  resumeLabel: string;
  jobTitle: string;
  matchScore: number;
  result: JobMatchResult;
  createdAt: string;
}

export interface DashboardActivityItem {
  id: string;
  label: string;
  detail: string;
  type: 'resume' | 'analysis' | 'job-match';
  score: number | null;
  createdAt: string;
}

export interface DashboardStats {
  totalResumes: number;
  totalAnalyses: number;
  totalJobMatches: number;
  averageAtsScore: number | null;
  averageJobMatchScore: number | null;
  recentActivity: DashboardActivityItem[];
}

export interface AiConfigStatus {
  configured: boolean;
  provider: string | null;
  providerSupported: boolean;
  model: string | null;
  hasApiKey: boolean;
  baseUrlHost: string | null;
  missingFields: string[];
  supportedProviders: string[];
}

export interface SettingsStatus {
  workspaceMode: string;
  database: string;
  maxUploadMb: number;
  aiRateLimitPerMin: number;
  ai: AiConfigStatus;
}
