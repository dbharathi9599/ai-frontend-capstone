import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ToolResultCard } from '../ToolResultCard';

describe('ToolResultCard', () => {
  it('renders pending state while tool input is streaming or available', () => {
    render(
      <ToolResultCard
        toolName="analyzeResumeMatch"
        toolCallId="call-pending"
        state="input-available"
        input={{ targetRole: 'Frontend Engineer' }}
      />
    );

    expect(screen.getByText(/analyzing resume & job description/i)).toBeInTheDocument();
  });

  it('renders resume match analysis output with score, keywords, and findings', () => {
    render(
      <ToolResultCard
        toolName="analyzeResumeMatch"
        toolCallId="call-match"
        state="output-available"
        output={{
          targetRole: 'Frontend Engineer',
          overallScore: 88,
          keywordCoverage: 85,
          impactScore: 80,
          matchedKeywords: ['React', 'TypeScript'],
          missingKeywords: ['GraphQL'],
          findings: [
            {
              category: 'Keywords',
              status: 'warning',
              detail: 'Missing GraphQL keyword',
              recommendation: 'Highlight GraphQL schema design in your summary',
            },
          ],
          summary: 'Strong frontend alignment with one keyword gap.',
          analyzedAt: '2026-04-01T00:00:00.000Z',
        }}
      />
    );

    expect(screen.getByText(/88/)).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('TypeScript')).toBeInTheDocument();
    expect(screen.getByText('GraphQL')).toBeInTheDocument();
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

    expect(screen.getByText(/greenhouse/i)).toBeInTheDocument();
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
