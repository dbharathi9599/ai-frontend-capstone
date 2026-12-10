import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ToolResultCard } from '../ToolResultCard';

describe('ToolResultCard', () => {
  it('renders loading state when tool input is available', () => {
    render(
      <ToolResultCard
        toolName="analyzeResumeMatch"
        toolCallId="call-1"
        state="input-available"
        input={{ targetRole: 'Frontend Engineer' }}
      />
    );

    expect(screen.getByText(/ats resume match analyzer/i)).toBeInTheDocument();
    expect(screen.getByText(/running analysis/i)).toBeInTheDocument();
  });

  it('renders resume match analysis output with score, strengths, and gaps', () => {
    render(
      <ToolResultCard
        toolName="analyzeResumeMatch"
        toolCallId="call-2"
        state="output-available"
        output={{
          overallScore: 84,
          targetRole: 'Senior Frontend Engineer',
          matchedKeywords: ['React', 'TypeScript', 'Vitest'],
          missingKeywords: ['Playwright'],
          summary: 'Strong frontend alignment with one keyword gap.',
          findings: [
            {
              category: 'Keyword Coverage',
              detail: 'Core frontend stack is well represented.',
              status: 'pass',
              recommendation: 'Add Playwright E2E experience to skills.',
            },
          ],
        }}
      />
    );

    expect(screen.getByText(/84/)).toBeInTheDocument();
    expect(screen.getByText(/senior frontend engineer/i)).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('Playwright')).toBeInTheDocument();
    expect(
      screen.getByText(/strong frontend alignment with one keyword gap/i)
    ).toBeInTheDocument();
  });

  it('renders job URL metadata audit output', () => {
    render(
      <ToolResultCard
        toolName="auditJobUrlMeta"
        toolCallId="call-audit"
        state="output-available"
        output={{
          url: 'https://boards.greenhouse.io/acme/jobs/123',
          hostname: 'boards.greenhouse.io',
          atsPlatform: 'Greenhouse',
          parsingTips: ['Keep section headings standard for Greenhouse parser'],
          recommendedFormat: 'Single-column PDF',
        }}
      />
    );

    expect(screen.getByText(/detected ats:\s*greenhouse/i)).toBeInTheDocument();
    expect(screen.getByText(/single-column pdf/i)).toBeInTheDocument();
    expect(
      screen.getByText(/keep section headings standard for greenhouse parser/i)
    ).toBeInTheDocument();
  });

  it('renders error state and invokes onRetry when Retry button is clicked', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <ToolResultCard
        toolName="analyzeResumeMatch"
        toolCallId="call-err"
        state="output-error"
        errorText="Tool execution timed out"
        onRetry={onRetry}
      />
    );

    expect(screen.getByText(/tool execution timed out/i)).toBeInTheDocument();
    const retryButton = screen.getByRole('button', { name: /retry/i });
    await user.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
