import type { ResumeData, TemplateId } from '../types';

export const TEMPLATE_META: {
  id: TemplateId;
  name: string;
  subtitle: string;
  description: string;
  accent: string;
  bestFor: string;
}[] = [
  {
    id: 'modern-professional',
    name: 'Modern Professional',
    subtitle: 'Navy banner & violet accents',
    description: 'Executive header banner with crisp section hierarchy designed for balanced tech and business roles.',
    accent: '#0f2544',
    bestFor: 'General & Product Roles',
  },
  {
    id: 'minimal-ats',
    name: 'Minimal ATS-Friendly',
    subtitle: 'Classic serif single-column',
    description: 'Ultra-clean, traditional typography with zero decorative clutter for maximum parser readability.',
    accent: '#111827',
    bestFor: 'Strict ATS & Corporate',
  },
  {
    id: 'software-developer',
    name: 'Software Developer',
    subtitle: 'Skills & projects forward',
    description: 'Highlights programming stack, engineering experience, and shipped projects with a sharp left accent bar.',
    accent: '#2563eb',
    bestFor: 'SWE, Full-Stack & AI/ML',
  },
  {
    id: 'fresh-graduate',
    name: 'Fresh Graduate',
    subtitle: 'Education & projects first',
    description: 'Centered academic header prioritizing coursework, technical skills, academic projects, and certifications.',
    accent: '#7c3aed',
    bestFor: 'Students & Internships',
  },
];

export function createEmptyResume(): ResumeData {
  return {
    title: 'My Resume',
    template: 'modern-professional',
    personalInfo: {
      fullName: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      portfolio: '',
      summary: '',
    },
    education: [
      {
        degree: '',
        institution: '',
        graduationYear: '',
        grade: '',
        coursework: '',
      },
    ],
    experience: [],
    projects: [
      {
        title: '',
        role: '',
        technologies: '',
        description: '',
        achievements: '',
        link: '',
      },
    ],
    skills: {
      technical: [],
      languages: [],
      frameworks: [],
      tools: [],
      soft: [],
    },
    certifications: [],
  };
}

// Used solely for template gallery visual preview — never inserted into SQLite or dashboard stats
export const SAMPLE_PREVIEW_RESUME: ResumeData = {
  title: 'Template Preview',
  template: 'modern-professional',
  personalInfo: {
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.edu',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/aarav-sharma-demo',
    github: 'github.com/aarav-sharma-demo',
    portfolio: 'aaravsharma.dev',
    summary:
      'Computer Science undergraduate focused on full-stack web engineering and practical AI systems. Built end-to-end applications using React, Node.js, TypeScript, and SQL databases with emphasis on clean architecture and reliable testing.',
  },
  education: [
    {
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'National Institute of Technology (Sample)',
      graduationYear: '2026',
      grade: '8.7 / 10 CGPA',
      coursework: 'Data Structures, DBMS, Operating Systems, Machine Learning, Web Technologies',
    },
  ],
  experience: [
    {
      jobTitle: 'Software Engineering Intern',
      company: 'Acme Cloud Labs (Sample)',
      location: 'Remote',
      duration: 'May 2025 – Jul 2025',
      responsibilities:
        'Built REST API endpoints using Node.js and Express for internal analytics dashboards\nImplemented responsive React and TypeScript UI components with form validation',
      achievements:
        'Added automated integration tests covering core API workflows and reduced manual QA checks',
    },
  ],
  projects: [
    {
      title: 'Campus Study Planner',
      role: 'Full-Stack Developer',
      technologies: 'React, TypeScript, Node.js, SQLite',
      description:
        'Developed a scheduling application helping students organize exams, assignments, and study sessions\nDesigned normalized relational schema and RESTful CRUD endpoints',
      achievements: 'Presented as a department mini project with live demo deployment',
      link: 'github.com/example/campus-planner',
    },
  ],
  skills: {
    languages: ['TypeScript', 'JavaScript', 'Python', 'SQL', 'Java'],
    technical: ['REST APIs', 'Data Structures', 'Algorithms', 'DBMS'],
    frameworks: ['React', 'Node.js', 'Express', 'Tailwind CSS'],
    tools: ['Git', 'GitHub', 'Docker', 'Postman', 'SQLite'],
    soft: ['Problem Solving', 'Teamwork', 'Communication'],
  },
  certifications: [
    {
      type: 'certification',
      name: 'Cloud Fundamentals Specialization',
      issuer: 'Coursera (Sample)',
      year: '2025',
      details: 'Completed coursework on deployment, networking, and monitoring basics',
    },
    {
      type: 'achievement',
      name: 'Finalist — College Annual Hackathon',
      issuer: 'CSE Student Association',
      year: '2024',
      details: 'Collaborated in a 4-member team to prototype an accessibility assistant in 24 hours',
    },
  ],
};

export function splitBulletLines(text: string): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s•\-*▪◦‣]+/, '').trim())
    .filter(Boolean);
}

export function formatRelativeDate(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getTemplateName(id: TemplateId): string {
  return TEMPLATE_META.find((t) => t.id === id)?.name || id;
}
