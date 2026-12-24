import { z } from 'zod';

export const TEMPLATE_IDS = [
  'modern-professional',
  'minimal-ats',
  'software-developer',
  'fresh-graduate',
];

const optionalStr = (max = 2000) =>
  z.string().max(max).optional().default('').transform((v) => v.trim());

export const personalInfoSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(150),
  email: z
    .string()
    .trim()
    .max(200)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Please enter a valid email address')
    .optional()
    .default(''),
  phone: optionalStr(50),
  location: optionalStr(150),
  linkedin: optionalStr(300),
  github: optionalStr(300),
  portfolio: optionalStr(300),
  summary: optionalStr(3000),
});

export const educationItemSchema = z.object({
  degree: optionalStr(200),
  institution: optionalStr(250),
  graduationYear: optionalStr(40),
  grade: optionalStr(60),
  coursework: optionalStr(600),
});

export const experienceItemSchema = z.object({
  jobTitle: optionalStr(200),
  company: optionalStr(200),
  location: optionalStr(150),
  duration: optionalStr(100),
  responsibilities: optionalStr(5000),
  achievements: optionalStr(3000),
});

export const projectItemSchema = z.object({
  title: optionalStr(200),
  role: optionalStr(150),
  technologies: optionalStr(500),
  description: optionalStr(5000),
  achievements: optionalStr(3000),
  link: optionalStr(300),
});

export const skillsSchema = z
  .object({
    technical: z.array(z.string().trim().max(80)).max(60).optional().default([]),
    languages: z.array(z.string().trim().max(80)).max(40).optional().default([]),
    frameworks: z.array(z.string().trim().max(80)).max(50).optional().default([]),
    tools: z.array(z.string().trim().max(80)).max(50).optional().default([]),
    soft: z.array(z.string().trim().max(80)).max(40).optional().default([]),
  })
  .optional()
  .default({ technical: [], languages: [], frameworks: [], tools: [], soft: [] });

export const certificationItemSchema = z.object({
  type: z.enum(['certification', 'achievement', 'activity']).optional().default('certification'),
  name: optionalStr(250),
  issuer: optionalStr(200),
  year: optionalStr(40),
  details: optionalStr(1000),
});

export const resumePayloadSchema = z.object({
  title: z.string().trim().min(1, 'Resume title is required').max(150),
  template: z.enum(TEMPLATE_IDS).optional().default('modern-professional'),
  personalInfo: personalInfoSchema,
  education: z.array(educationItemSchema).max(15).optional().default([]),
  experience: z.array(experienceItemSchema).max(20).optional().default([]),
  projects: z.array(projectItemSchema).max(20).optional().default([]),
  skills: skillsSchema,
  certifications: z.array(certificationItemSchema).max(30).optional().default([]),
});

export const templateUpdateSchema = z.object({
  template: z.enum(TEMPLATE_IDS),
});

// AI request schemas
export const aiSummaryRequestSchema = z.object({
  resumeData: z.record(z.any()),
  targetRole: z.string().trim().max(150).optional().default(''),
  tone: z.enum(['professional', 'concise', 'impactful', 'fresh-graduate']).optional().default('professional'),
});

export const aiEnhanceRequestSchema = z.object({
  section: z.enum(['experience', 'project', 'summary', 'certification', 'general']),
  content: z.string().trim().min(5, 'Please provide text to improve').max(6000),
  context: z.record(z.any()).optional().default({}),
});

export const aiSkillsRequestSchema = z.object({
  resumeData: z.record(z.any()),
  targetRole: z.string().trim().max(150).optional().default(''),
});

// Structured AI output validation schemas
export const aiSummaryOutputSchema = z.object({
  suggestions: z.array(z.string().min(10)).min(1).max(5),
  notes: z.string().optional().default(''),
});

export const aiEnhanceOutputSchema = z.object({
  improvedText: z.string().min(1),
  bullets: z.array(z.string()).optional().default([]),
  changesMade: z.array(z.string()).optional().default([]),
  actionVerbsUsed: z.array(z.string()).optional().default([]),
});

export const aiSkillsOutputSchema = z.object({
  technical: z.array(z.string()).optional().default([]),
  languages: z.array(z.string()).optional().default([]),
  frameworks: z.array(z.string()).optional().default([]),
  tools: z.array(z.string()).optional().default([]),
  soft: z.array(z.string()).optional().default([]),
  rationale: z.string().optional().default(''),
});

export const aiAnalysisOutputSchema = z.object({
  overallFeedback: z.string(),
  summaryEvaluation: z.object({
    status: z.enum(['strong', 'good', 'needs-improvement', 'missing']),
    feedback: z.string(),
  }),
  skillsEvaluation: z.object({
    status: z.enum(['strong', 'good', 'needs-improvement', 'missing']),
    feedback: z.string(),
  }),
  educationReview: z.object({
    status: z.enum(['strong', 'good', 'needs-improvement', 'missing']),
    feedback: z.string(),
  }),
  experienceReview: z.object({
    status: z.enum(['strong', 'good', 'needs-improvement', 'missing']),
    feedback: z.string(),
  }),
  projectReview: z.object({
    status: z.enum(['strong', 'good', 'needs-improvement', 'missing']),
    feedback: z.string(),
  }),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  missingSections: z.array(z.string()).default([]),
  grammarSuggestions: z.array(z.string()).default([]),
  formattingSuggestions: z.array(z.string()).default([]),
  weakBulletPoints: z
    .array(
      z.object({
        original: z.string(),
        issue: z.string(),
        suggestion: z.string(),
      })
    )
    .default([]),
  actionVerbSuggestions: z.array(z.string()).default([]),
  recommendations: z.array(z.string()).default([]),
});

export const aiJobMatchEnhancementSchema = z.object({
  jobTitle: z.string().optional().default(''),
  summary: z.string().optional().default(''),
  matchingExperienceHighlights: z.array(z.string()).default([]),
  tailoringSuggestions: z.array(z.string()).default([]),
  honestGapsNote: z.string().optional().default(''),
});

export function formatZodError(err) {
  if (!err?.issues) return 'Invalid input data';
  return err.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`).join('; ');
}
