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

    const input = screen.getByPlaceholderText(/ask career copilot/i);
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
                score: 91,
                matchedKeywords: ['React', 'TypeScript'],
                missingKeywords: ['GraphQL'],
                summary: 'Great match for frontend architecture.',
                findings: [
                  {
                    category: 'Architecture',
                    detail: 'Strong component design background.',
                    status: 'pass',
                    recommendation: 'Highlight GraphQL experience.',
                  },
                ],
              },
            },
            {
              type: 'tool-auditJobUrlMeta',
              toolCallId: 'call-audit-1',
              state: 'output-available',
              input: {},
              output: {
                url: 'https://boards.greenhouse.io/company/jobs/99',
                hostname: 'boards.greenhouse.io',
                atsPlatform: 'Greenhouse',
                parsingTips: ['Avoid multi-column tables'],
                recommendedFormat: 'Clean PDF',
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
    expect(
      screen.getByText('Here are your analysis results:')
    ).toBeInTheDocument();
    expect(screen.getByText(/staff frontend engineer/i)).toBeInTheDocument();
    expect(screen.getByText(/91/)).toBeInTheDocument();
    expect(screen.getByText(/detected ats:\s*greenhouse/i)).toBeInTheDocument();
    expect(screen.getByText(/clean pdf/i)).toBeInTheDocument();
  });

  it('displays pending state when status is submitted', () => {
    mockUseChat.mockReturnValue({
      messages: [
        {
          id: 'msg-u1',
          role: 'user',
          parts: [{ type: 'text', text: 'Check my resume' }],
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

    expect(screen.getByRole('button', { name: /sending/i })).toBeDisabled();
  });

  it('renders partial assistant response and disables send button while streaming', () => {
    mockUseChat.mockReturnValue({
      messages: [
        {
          id: 'msg-a1',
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

    expect(screen.getByText('Streaming partial response...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sending/i })).toBeDisabled();
  });

  it('shows error banner and invokes regenerate when Retry button is clicked', async () => {
    const user = userEvent.setup();
    mockUseChat.mockReturnValue({
      messages: [
        {
          id: 'msg-u2',
          role: 'user',
          parts: [{ type: 'text', text: 'Try again' }],
        },
      ],
      sendMessage: mockSendMessage,
      status: 'error',
      error: new Error('Network connection dropped'),
      stop: mockStop,
      setMessages: mockSetMessages,
      regenerate: mockRegenerate,
    });

    render(<StreamingChat />);

    expect(screen.getByText(/network connection dropped/i)).toBeInTheDocument();
    const retryButton = screen.getByRole('button', { name: /retry/i });
    await user.click(retryButton);
    expect(mockRegenerate).toHaveBeenCalledTimes(1);
  });
});
