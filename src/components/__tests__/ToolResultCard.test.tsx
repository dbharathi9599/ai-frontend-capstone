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

  it('renders resume match analysis output with score, skills, and recommendations', () => {
    render(
      <ToolResultCard
        toolName="analyzeResumeMatch"
        toolCallId="call-match"
        state="output-available"
        output={{
          matchScore: 88,
          matchedSkills: ['React', 'TypeScript'],
          missingSkills: ['GraphQL'],
          recommendations: ['Highlight GraphQL schema design in your summary'],
        }}
      />
    );

    expect(screen.getByText(/88%/)).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('TypeScript')).toBeInTheDocument();
    expect(screen.getByText('GraphQL')).toBeInTheDocument();
    expect(
      screen.getByText(/highlight graphql schema design in your summary/i)
    ).toBeInTheDocument();
  });

  it('renders job URL metadata audit output', () => {
    render(
      <ToolResultCard
        toolName="auditJobUrlMeta"
        toolCallId="call-audit"
        state="output-available"
        output={{
          url: 'https://example.com/jobs/ai-frontend',
          status: 200,
          title: 'AI Frontend Engineer',
          notes: 'Metadata is complete and indexable.',
        }}
      />
    );

    expect(screen.getByText('AI Frontend Engineer')).toBeInTheDocument();
    expect(screen.getByText(/200/)).toBeInTheDocument();
    expect(
      screen.getByText(/metadata is complete and indexable/i)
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
