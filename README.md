# ATS Resume Score Analyzer & Career Copilot

An AI-powered Career Copilot built with **Next.js 14**, **Vercel AI SDK v5** (`ai` ^5.0.0, `@ai-sdk/react` ^2.0.0, `@ai-sdk/google` ^2.0.0), **Zod**, and **Tailwind CSS**.

---

## FE-07: Tool Results & Structured Output in the UI

Server-side tools are defined in `src/lib/tools.ts`, wired into `streamText` in `src/app/api/chat/route.ts` with `stopWhen: stepCountIs(5)`, and rendered in `src/components/StreamingChat.tsx` using `src/components/ToolResultCard.tsx`.

### UI Tool Part States

Every typed tool part (`part.type.startsWith('tool-')`) renders a distinct, smooth-transitioning (`transition-all duration-200`) state in `ToolResultCard`:

1. **`input-streaming`** — Animated skeleton with live argument preview as the model streams parameters.
2. **`input-available`** — Active execution indicator displaying the validated inputs being processed.
3. **`output-available`** — Structured ATS Match Score Card (overall score ring, keyword coverage & impact bars, matched/missing skill badges, and prioritized findings table) or Job URL Audit Card.
4. **`output-error`** — Recoverable error card explaining what went wrong and how to adjust the input.

---

## Tool Contracts (`src/lib/tools.ts`)

### 1. `analyzeResumeMatch`

Scores a resume against a target role and optional job keywords, returning matched/missing skills and prioritized ATS findings.

**Zod Input Schema (`analyzeResumeMatchInputSchema`)**

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resumeText` | `string` | Yes | Candidate resume text or summary (min 20 chars). Pass `"TRIGGER_ERROR"` to test the error state. |
| `targetRole` | `string` | Yes | Target job title (e.g., `"Senior Frontend Engineer"`). |
| `jobKeywords` | `string[]` | No | Optional list of keywords/skills from the job description. |

**Structured Return Shape (`AnalyzeResumeMatchOutput`)**

```ts
interface AnalyzeResumeMatchOutput {
  targetRole: string;
  overallScore: number;       // 0–100 weighted ATS score
  keywordCoverage: number;    // 0–100 percentage of matched keywords
  impactScore: number;        // 0–100 metrics, action verbs & structure score
  matchedKeywords: string[];
  missingKeywords: string[];
  findings: Array<{
    category: string;
    status: 'pass' | 'warning' | 'fail';
    detail: string;
    recommendation: string;
  }>;
  summary: string;
  analyzedAt: string;         // ISO timestamp
}
```

### 2. `auditJobUrlMeta`

Inspects a job posting URL to detect the likely ATS platform (Greenhouse, Lever, Workday, Ashby) and provide parsing tips.

**Zod Input Schema (`auditJobUrlMetaInputSchema`)**

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `jobUrl` | `string` | Yes | Full `http://` or `https://` job posting URL. Pass `"TRIGGER_ERROR"` or an invalid URL to test error handling. |

**Structured Return Shape (`AuditJobUrlMetaOutput`)**

```ts
interface AuditJobUrlMetaOutput {
  url: string;
  hostname: string;
  atsPlatform: string;
  parsingTips: string[];
  recommendedFormat: string;
}
```

---

## How to Test in the Chat UI

### Trigger a Successful Tool Call

Send a prompt such as:

> Analyze this resume for a Senior Frontend Engineer role: "Built React and TypeScript web applications with Next.js and Tailwind CSS, reduced bundle size by 35% and improved accessibility across 120k monthly users. Experience, Skills, Education."

Or audit a job URL:

> Audit this job posting URL for ATS tips: https://boards.greenhouse.io/vercel/jobs/123456

### Trigger the Designed Error State

Send a prompt containing the deliberate error trigger or invalid input:

> Run analyzeResumeMatch with resumeText "TRIGGER_ERROR" for targetRole "Frontend Engineer".

The UI will transition from `input-streaming` → `input-available` → `output-error` and render the recoverable error card instead of crashing.
