'use client';

import type {
  AnalyzeResumeMatchOutput,
  AuditJobUrlMetaOutput,
} from '@/lib/tools';

export type ToolPartState =
  | 'input-streaming'
  | 'input-available'
  | 'output-available'
  | 'output-error';

export interface ToolResultCardProps {
  toolName: string;
  toolCallId: string;
  state: ToolPartState;
  input?: Record<string, unknown>;
  output?: unknown;
  errorText?: string;
  onRetry?: () => void;
}

function formatToolLabel(toolName: string): string {
  if (toolName === 'analyzeResumeMatch') return 'ATS Resume Match Analyzer';
  if (toolName === 'auditJobUrlMeta') return 'Job URL ATS Auditor';
  return toolName;
}

function ScoreBadge({ score }: { score: number }) {
  const colorClass =
    score >= 75
      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
      : score >= 50
        ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
        : 'border-rose-500/40 bg-rose-500/15 text-rose-300';

  return (
    <div
      className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full border-2 font-semibold transition-all duration-200 ${colorClass}`}
    >
      <span className="text-base leading-none">{score}</span>
      <span className="text-[10px] opacity-80">/100</span>
    </div>
  );
}

function StatusPill({ status }: { status: 'pass' | 'warning' | 'fail' }) {
  const styles = {
    pass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    fail: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  };
  const labels = {
    pass: 'Pass',
    warning: 'Improve',
    fail: 'Gap',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

function InputPreview({ input }: { input?: Record<string, unknown> }) {
  if (!input || Object.keys(input).length === 0) {
    return (
      <p className="text-xs italic text-slate-400">
        Assembling tool arguments...
      </p>
    );
  }

  return (
    <dl className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
      {Object.entries(input).map(([key, value]) => {
        const displayValue = Array.isArray(value)
          ? value.join(', ')
          : typeof value === 'string'
            ? value.length > 90
              ? `${value.slice(0, 90)}...`
              : value
            : JSON.stringify(value);

        return (
          <div
            key={key}
            className="rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5"
          >
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {key}
            </dt>
            <dd className="mt-0.5 break-words text-slate-200">
              {displayValue || '—'}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function ToolResultCard({
  toolName,
  toolCallId,
  state,
  input,
  output,
  errorText,
  onRetry,
}: ToolResultCardProps) {
  const label = formatToolLabel(toolName);

  // 1. input-streaming: animated skeleton + live parameter preview
  if (state === 'input-streaming') {
    return (
      <div
        data-tool-call-id={toolCallId}
        className="my-2 rounded-xl border border-indigo-500/30 bg-slate-900/80 p-3.5 shadow-sm transition-all duration-200"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-400" />
            <span className="text-xs font-semibold text-indigo-200">
              {label}
            </span>
          </div>
          <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
            Preparing inputs...
          </span>
        </div>
        <div className="space-y-2">
          <div className="h-3 w-3/4 animate-pulse rounded bg-slate-800" />
          <InputPreview input={input} />
        </div>
      </div>
    );
  }

  // 2. input-available: active execution state with validated inputs
  if (state === 'input-available') {
    return (
      <div
        data-tool-call-id={toolCallId}
        className="my-2 rounded-xl border border-sky-500/35 bg-slate-900/90 p-3.5 shadow-sm transition-all duration-200"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
            <span className="text-xs font-semibold text-sky-200">{label}</span>
          </div>
          <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-300">
            Running analysis...
          </span>
        </div>
        <InputPreview input={input} />
      </div>
    );
  }

  // 4. output-error: designed, recoverable error state card
  if (state === 'output-error') {
    return (
      <div
        data-tool-call-id={toolCallId}
        role="alert"
        className="my-2 rounded-xl border border-rose-500/40 bg-rose-950/25 p-4 shadow-sm transition-all duration-200"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/20 text-xs font-bold text-rose-300">
                !
              </span>
              <h4 className="text-sm font-semibold text-rose-200">
                {label} could not complete
              </h4>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-rose-100/90">
              {errorText ||
                'The tool encountered invalid or incomplete input while processing your request.'}
            </p>
            <p className="mt-2 text-[11px] text-rose-200/75">
              Tip: Provide at least 20 characters of resume text and a valid
              target role (or a full https:// job URL), and avoid test error
              triggers.
            </p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="shrink-0 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-xs font-medium text-rose-100 transition-colors hover:bg-rose-500/30"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  // 3. output-available: rich structured UI component
  if (toolName === 'analyzeResumeMatch' && output) {
    const data = output as AnalyzeResumeMatchOutput;

    return (
      <div
        data-tool-call-id={toolCallId}
        className="my-2.5 overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900/95 shadow-md transition-all duration-200"
      >
        {/* Header with score ring */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-950/50 px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                ATS Report
              </span>
              <span className="truncate text-xs text-slate-400">
                Target: {data.targetRole}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              {data.summary}
            </p>
          </div>
          <ScoreBadge score={data.overallScore} />
        </div>

        {/* Sub-score bars */}
        <div className="grid grid-cols-1 gap-3 border-b border-slate-800 px-4 py-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-slate-400">Keyword Coverage</span>
              <span className="font-semibold text-slate-200">
                {data.keywordCoverage}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-indigo-400 transition-all duration-200"
                style={{ width: `${data.keywordCoverage}%` }}
              />
            </div>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-slate-400">Impact &amp; Formatting</span>
              <span className="font-semibold text-slate-200">
                {data.impactScore}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-200"
                style={{ width: `${data.impactScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* Matched vs Missing skills */}
        <div className="grid grid-cols-1 gap-3 border-b border-slate-800 px-4 py-3 sm:grid-cols-2">
          <div>
            <h5 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              Matched Skills ({data.matchedKeywords.length})
            </h5>
            <div className="flex flex-wrap gap-1.5">
              {data.matchedKeywords.length > 0 ? (
                data.matchedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-200"
                  >
                    {kw}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">None detected</span>
              )}
            </div>
          </div>
          <div>
            <h5 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              Missing Keywords ({data.missingKeywords.length})
            </h5>
            <div className="flex flex-wrap gap-1.5">
              {data.missingKeywords.length > 0 ? (
                data.missingKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-200"
                  >
                    {kw}
                  </span>
                ))
              ) : (
                <span className="text-xs text-emerald-400">
                  All target keywords covered
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Structured findings table */}
        <div className="px-4 py-3">
          <h5 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Prioritized Findings
          </h5>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                  <th className="py-1.5 pr-3 font-medium">Check</th>
                  <th className="py-1.5 pr-3 font-medium">Status</th>
                  <th className="py-1.5 font-medium">Recommendation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.findings.map((finding) => (
                  <tr key={finding.category}>
                    <td className="py-2 pr-3 align-top font-medium text-slate-200">
                      {finding.category}
                      <div className="mt-0.5 text-[11px] font-normal text-slate-400">
                        {finding.detail}
                      </div>
                    </td>
                    <td className="py-2 pr-3 align-top">
                      <StatusPill status={finding.status} />
                    </td>
                    <td className="py-2 align-top text-slate-300">
                      {finding.recommendation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (toolName === 'auditJobUrlMeta' && output) {
    const data = output as AuditJobUrlMetaOutput;

    return (
      <div
        data-tool-call-id={toolCallId}
        className="my-2.5 rounded-xl border border-slate-700/80 bg-slate-900/95 p-4 shadow-md transition-all duration-200"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div>
            <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Job URL Audit
            </span>
            <h4 className="mt-1 text-sm font-semibold text-slate-100">
              Detected ATS: {data.atsPlatform}
            </h4>
            <p className="text-xs text-slate-400">{data.hostname}</p>
          </div>
          <span className="rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-1 text-xs text-slate-200">
            {data.recommendedFormat}
          </span>
        </div>
        <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
          {data.parsingTips.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // Fallback structured card for any other tool output
  return (
    <div
      data-tool-call-id={toolCallId}
      className="my-2 rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 text-xs text-slate-200 transition-all duration-200"
    >
      <div className="mb-1.5 font-semibold text-emerald-300">{label}</div>
      <div className="text-slate-300">
        {typeof output === 'string' ? output : 'Tool execution completed.'}
      </div>
    </div>
  );
}
