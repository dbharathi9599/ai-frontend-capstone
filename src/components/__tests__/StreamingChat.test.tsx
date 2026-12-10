import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StreamingChat } from '../StreamingChat';

const mockSendMessage = vi.fn();
const mockStop = vi.fn();
const mockSetMessages = vi.fn();
const mockRegenerate = vi.fn();
const mockUseChat = vi.fn();

vi.mock('@ai-sdk/react', () => ({
  useChat: (...args: unknown[]) => mockUseChat(...args),
}));

vi.mock('ai', () => ({
  DefaultChatTransport: vi.fn().mockImplementation(() => ({})),
}));

describe('StreamingChat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseChat.mockReturnValue({
      messages: [],
      sendMessage: mockSendMessage,
      status: 'ready',
      error: undefined,
      stop: mockStop,
      setMessages: mockSetMessages,
      regenerate: mockRegenerate,
    });
  });

  it('prevents empty form submission and submits valid prompt text', async () => {
    const user = userEvent.setup();
    render(<StreamingChat />);

    const input = screen.getByPlaceholderText(/ask to analyze a resume/i);
    const sendButton = screen.getByRole('button', { name: /^send$/i });

    expect(sendButton).toBeDisabled();

    await user.type(input, '   ');
    expect(sendButton).toBeDisabled();

    await user.clear(input);
    await user.type(input, 'Compare my React resume with a Staff Frontend role');
    expect(sendButton).toBeEnabled();

    await user.click(sendButton);

    expect(mockSendMessage).toHaveBeenCalledWith({
      text: 'Compare my React resume with a Staff Frontend role',
    });
    expect(input).toHaveValue('');
  });

  it('renders all chat message part types (text, tool-analyzeResumeMatch, tool-auditJobUrlMeta)', () => {
    mockUseChat.mockReturnValue({
      messages: [
        {
          id: 'msg-1',
          role: 'user',
          parts: [{ type: 'text', text: 'Analyze my resume and audit this job URL' }],
        },
        {
          id: 'msg-2',
          role: 'assistant',
          parts: [
            { type: 'text', text: 'Here are your analysis results:' },
            {
              type: 'tool-analyzeResumeMatch',
              toolCallId: 'call-resume-1',
              state: 'output-available',
              input: {},
              output: {
                targetRole: 'Staff Frontend Engineer',
                overallScore: 91,
                keywordCoverage: 90,
                impactScore: 88,
                matchedKeywords: ['Next.js', 'Vitest'],
                missingKeywords: ['Docker'],
                findings: [
                  {
                    category: 'Infrastructure',
                    status: 'warning',
                    detail: 'Missing Docker keyword',
                    recommendation: 'Add Docker containerization notes',
                  },
                ],
                summary: 'Strong frontend match overall.',
                analyzedAt: '2026-04-01T00:00:00.000Z',
              },
            },
            {
              type: 'tool-auditJobUrlMeta',
              toolCallId: 'call-audit-1',
              state: 'output-available',
              input: {},
              output: {
                url: 'https://boards.greenhouse.io/acme/jobs/staff-fe',
                hostname: 'boards.greenhouse.io',
                atsPlatform: 'Greenhouse',
                parsingTips: ['Use standard section headings'],
                recommendedFormat: 'Single-column PDF',
              },
            },
          ],
        },
      ],
      sendMessage: mockSendMessage,
      status: 'ready',
      error: undefined,
      stop: mockStop,
      setMessages: mockSetMessages,
      regenerate: mockRegenerate,
    });

    render(<StreamingChat />);

    expect(
      screen.getByText('Analyze my resume and audit this job URL')
    ).toBeInTheDocument();
    expect(screen.getByText('Here are your analysis results:')).toBeInTheDocument();
    expect(screen.getByText(/91/)).toBeInTheDocument();
    expect(screen.getByText('Next.js')).toBeInTheDocument();
    expect(screen.getByText(/greenhouse/i)).toBeInTheDocument();
  });

  it('displays pending state when status is submitted', () => {
    mockUseChat.mockReturnValue({
      messages: [
        {
          id: 'msg-1',
          role: 'user',
          parts: [{ type: 'text', text: 'Audit my resume' }],
        },
      ],
      sendMessage: mockSendMessage,
      status: 'submitted',
      error: undefined,
      stop: mockStop,
      setMessages: mockSetMessages,
      regenerate: mockRegenerate,
    });

    render(<StreamingChat />);

    expect(screen.getByText(/thinking/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /stop/i })).toBeInTheDocument();
  });

  it('allows stopping an active response in streaming state', async () => {
    const user = userEvent.setup();
    mockUseChat.mockReturnValue({
      messages: [
        {
          id: 'msg-1',
          role: 'assistant',
          parts: [{ type: 'text', text: 'Streaming partial response...' }],
        },
      ],
      sendMessage: mockSendMessage,
      status: 'streaming',
      error: undefined,
      stop: mockStop,
      setMessages: mockSetMessages,
      regenerate: mockRegenerate,
    });

    render(<StreamingChat />);

    const stopButton = screen.getByRole('button', { name: /stop/i });
    await user.click(stopButton);
    expect(mockStop).toHaveBeenCalledTimes(1);
  });

  it('renders error state and triggers regenerate on retry', async () => {
    const user = userEvent.setup();
    mockUseChat.mockReturnValue({
      messages: [],
      sendMessage: mockSendMessage,
      status: 'error',
      error: new Error('Rate limit exceeded'),
      stop: mockStop,
      setMessages: mockSetMessages,
      regenerate: mockRegenerate,
    });

    render(<StreamingChat />);

    expect(screen.getByText(/rate limit exceeded/i)).toBeInTheDocument();
    const retryButton = screen.getByRole('button', { name: /retry/i });
    await user.click(retryButton);
    expect(mockRegenerate).toHaveBeenCalledTimes(1);
  });
});
