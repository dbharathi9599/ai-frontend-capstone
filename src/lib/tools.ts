import { tool } from 'ai';
import { z } from 'zod';

export const analyzeResumeMatchInputSchema = z.object({
  resumeText: z
    .string()
    .describe(
      'The candidate resume text or summary to evaluate. Pass "TRIGGER_ERROR" to test the designed error state.'
    ),
  targetRole: z
    .string()
    .describe(
      'The target job title or role (e.g., "Senior Frontend Engineer", "Full-Stack Developer").'
    ),
  jobKeywords: z
    .array(z.string())
    .optional()
    .describe(
      'Optional list of specific keywords or skills from the job description to check against the resume.'
    ),
});

export type AnalyzeResumeMatchInput = z.infer<typeof analyzeResumeMatchInputSchema>;

export interface AtsFinding {
  category: string;
  status: 'pass' | 'warning' | 'fail';
  detail: string;
  recommendation: string;
}

export interface AnalyzeResumeMatchOutput {
  targetRole: string;
  overallScore: number;
  keywordCoverage: number;
  impactScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  findings: AtsFinding[];
  summary: string;
  analyzedAt: string;
}

export const auditJobUrlMetaInputSchema = z.object({
  jobUrl: z
    .string()
    .describe(
      'A job posting URL (https://...) to audit for ATS platform type and application tips. Pass "TRIGGER_ERROR" or an invalid URL to test error handling.'
    ),
});

export type AuditJobUrlMetaInput = z.infer<typeof auditJobUrlMetaInputSchema>;

export interface AuditJobUrlMetaOutput {
  url: string;
  hostname: string;
  atsPlatform: string;
  parsingTips: string[];
  recommendedFormat: string;
}

const ROLE_KEYWORD_PRESETS: Array<{ match: RegExp; keywords: string[] }> = [
  {
    match: /front[\s-]?end|react|ui|web/i,
    keywords: [
      'React',
      'TypeScript',
      'Next.js',
      'Tailwind CSS',
      'JavaScript',
      'HTML',
      'CSS',
      'Accessibility',
      'REST API',
      'Testing',
    ],
  },
  {
    match: /full[\s-]?stack|software|engineer|developer/i,
    keywords: [
      'TypeScript',
      'React',
      'Node.js',
      'SQL',
      'API',
      'Git',
      'CI/CD',
      'Testing',
      'Cloud',
      'System Design',
    ],
  },
  {
    match: /data|ml|ai|machine learning/i,
    keywords: [
      'Python',
      'SQL',
      'Machine Learning',
      'PyTorch',
      'Pandas',
      'Data Pipeline',
      'Evaluation',
      'Statistics',
      'LLM',
      'Deployment',
    ],
  },
  {
    match: /product|pm|manager/i,
    keywords: [
      'Roadmap',
      'KPIs',
      'A/B Testing',
      'User Research',
      'SQL',
      'Stakeholder Management',
      'Agile',
      'Prioritization',
      'Go-to-Market',
      'Analytics',
    ],
  },
];

function getDefaultKeywordsForRole(targetRole: string): string[] {
  for (const preset of ROLE_KEYWORD_PRESETS) {
    if (preset.match.test(targetRole)) {
      return preset.keywords;
    }
  }
  return [
    'Leadership',
    'Collaboration',
    'Problem Solving',
    'Project Management',
    'Communication',
    'Metrics',
    'Agile',
    'Documentation',
  ];
}

export const analyzeResumeMatch = tool({
  description:
    'Analyze a resume against a target role and optional job keywords, returning an ATS match score, matched vs. missing skills, and prioritized findings.',
  inputSchema: analyzeResumeMatchInputSchema,
  execute: async ({
    resumeText,
    targetRole,
    jobKeywords,
  }): Promise<AnalyzeResumeMatchOutput> => {
    const trimmedResume = resumeText.trim();
    const trimmedRole = targetRole.trim();

    if (
      trimmedResume.toUpperCase().includes('TRIGGER_ERROR') ||
      trimmedRole.toUpperCase().includes('TRIGGER_ERROR')
    ) {
      throw new Error(
        'Simulated ATS parser failure: Unable to extract structured sections because "TRIGGER_ERROR" was detected. Remove the trigger keyword and retry.'
      );
    }

    if (trimmedResume.length < 20 || trimmedRole.length < 2) {
      throw new Error(
        'Insufficient resume content: Provide at least 20 characters of resume text and a valid target role to run the ATS match analysis.'
      );
    }

    const candidateKeywords =
      jobKeywords && jobKeywords.length > 0
        ? Array.from(new Set(jobKeywords.map((k) => k.trim()).filter(Boolean)))
        : getDefaultKeywordsForRole(trimmedRole);

    const lowerResume = trimmedResume.toLowerCase();
    const matchedKeywords: string[] = [];
    const missingKeywords: string[] = [];

    for (const keyword of candidateKeywords) {
      if (lowerResume.includes(keyword.toLowerCase())) {
        matchedKeywords.push(keyword);
      } else {
        missingKeywords.push(keyword);
      }
    }

    const keywordCoverage =
      candidateKeywords.length > 0
        ? Math.round((matchedKeywords.length / candidateKeywords.length) * 100)
        : 0;

    const hasMetrics = /\d+%|\$\d+|\d+\s*(users|requests|ms|x|hours|days|months|years)/i.test(
      trimmedResume
    );
    const hasActionVerbs =
      /\b(built|led|designed|implemented|optimized|reduced|increased|launched|architected|delivered|improved|automated)\b/i.test(
        trimmedResume
      );
    const hasStandardSections =
      /\b(experience|skills|education|projects|summary)\b/i.test(trimmedResume);

    let impactScore = 40;
    if (hasMetrics) impactScore += 30;
    if (hasActionVerbs) impactScore += 20;
    if (trimmedResume.length >= 180) impactScore += 10;
    impactScore = Math.min(100, impactScore);

    const overallScore = Math.round(keywordCoverage * 0.6 + impactScore * 0.4);

    const findings: AtsFinding[] = [
      {
        category: 'Keyword Alignment',
        status:
          keywordCoverage >= 70
            ? 'pass'
            : keywordCoverage >= 40
              ? 'warning'
              : 'fail',
        detail: `Matched ${matchedKeywords.length} of ${candidateKeywords.length} target keywords (${keywordCoverage}%).`,
        recommendation:
          missingKeywords.length > 0
            ? `Incorporate missing terms naturally into experience bullets: ${missingKeywords.slice(0, 4).join(', ')}.`
            : 'Strong keyword alignment for this target role.',
      },
      {
        category: 'Quantified Impact',
        status: hasMetrics ? 'pass' : 'warning',
        detail: hasMetrics
          ? 'Detected measurable outcomes (percentages, counts, or time/cost metrics).'
          : 'No clear quantified metrics detected in the provided resume text.',
        recommendation: hasMetrics
          ? 'Keep leading bullets with concrete numbers and before/after deltas.'
          : 'Add measurable impact (e.g., "Reduced page load time by 35%") to key bullets.',
      },
      {
        category: 'Action Verbs',
        status: hasActionVerbs ? 'pass' : 'warning',
        detail: hasActionVerbs
          ? 'Strong ownership verbs detected (e.g., built, led, optimized).'
          : 'Few strong action verbs detected.',
        recommendation: hasActionVerbs
          ? 'Maintain active voice at the start of every bullet point.'
          : 'Start bullets with strong verbs like Architected, Automated, or Delivered.',
      },
      {
        category: 'ATS Section Structure',
        status: hasStandardSections ? 'pass' : 'warning',
        detail: hasStandardSections
          ? 'Standard ATS-recognizable section headers detected.'
          : 'Standard section labels (Summary, Experience, Skills, Education) were not clearly detected.',
        recommendation: hasStandardSections
          ? 'Use a single-column layout with standard headings for reliable parsing.'
          : 'Include explicit Experience, Skills, and Education headings.',
      },
    ];

    const summary =
      overallScore >= 75
        ? `Strong ATS match (${overallScore}/100) for ${trimmedRole}. Focus on polishing remaining keyword gaps.`
        : overallScore >= 50
          ? `Moderate ATS match (${overallScore}/100) for ${trimmedRole}. Adding missing role keywords and metrics will lift your score.`
          : `Low ATS match (${overallScore}/100) for ${trimmedRole}. Tailor your skills and experience bullets to the target role keywords.`;

    return {
      targetRole: trimmedRole,
      overallScore,
      keywordCoverage,
      impactScore,
      matchedKeywords,
      missingKeywords,
      findings,
      summary,
      analyzedAt: new Date().toISOString(),
    };
  },
});

export const auditJobUrlMeta = tool({
  description:
    'Inspect a job posting URL to identify the likely ATS platform and provide formatting recommendations.',
  inputSchema: auditJobUrlMetaInputSchema,
  execute: async ({ jobUrl }): Promise<AuditJobUrlMetaOutput> => {
    const trimmed = jobUrl.trim();
    if (trimmed.toUpperCase().includes('TRIGGER_ERROR')) {
      throw new Error(
        'Simulated URL audit failure: Unable to inspect job posting metadata due to "TRIGGER_ERROR".'
      );
    }

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw new Error(
        `Invalid job URL "${trimmed}". Please provide a full https:// URL (e.g., https://boards.greenhouse.io/company/jobs/123).`
      );
    }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('Unsupported URL protocol. Only http:// and https:// URLs are supported.');
    }

    const host = parsed.hostname.toLowerCase();
    let atsPlatform = 'Custom / Unknown ATS';
    let parsingTips = [
      'Use a clean single-column PDF or DOCX without text boxes or tables.',
      'Mirror exact job title and core skill keywords from the posting.',
    ];
    let recommendedFormat = 'Single-column PDF (text-selectable)';

    if (host.includes('greenhouse.io')) {
      atsPlatform = 'Greenhouse';
      parsingTips = [
        'Greenhouse parses plain headings cleanly; avoid multi-column sidebars.',
        'Include exact skill names in a dedicated Skills section for recruiter search.',
      ];
    } else if (host.includes('lever.co')) {
      atsPlatform = 'Lever';
      parsingTips = [
        'Lever extracts links and contact info from the top header—keep them plain text.',
        'Use standard MM/YYYY date ranges for each role.',
      ];
    } else if (host.includes('myworkdayjobs.com') || host.includes('workday.com')) {
      atsPlatform = 'Workday';
      parsingTips = [
        'Workday autofill struggles with complex PDFs—DOCX often parses most reliably.',
        'Avoid icons, skill bars, and graphics near job titles or dates.',
      ];
      recommendedFormat = 'DOCX or simple single-column PDF';
    } else if (host.includes('ashbyhq.com')) {
      atsPlatform = 'Ashby';
      parsingTips = [
        'Ashby supports clean PDFs well; highlight links to GitHub or portfolio clearly.',
        'Keep bullet points concise and metric-driven.',
      ];
    }

    return {
      url: parsed.toString(),
      hostname: parsed.hostname,
      atsPlatform,
      parsingTips,
      recommendedFormat,
    };
  },
});

export const tools = {
  analyzeResumeMatch,
  auditJobUrlMeta,
};
