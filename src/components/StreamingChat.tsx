'use client';

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useChat } from '@ai-sdk/react';
import { ToolResultCard, type ToolPartState } from '@/components/ToolResultCard';

const STARTER_PROMPTS = [
  {
    label: 'Analyze sample resume',
    prompt:
      'Analyze this resume for a Senior Frontend Engineer role: "Built React and TypeScript web applications with Next.js and Tailwind CSS, reduced bundle size by 35% and improved accessibility across 120k monthly users. Experience, Skills, Education."',
  },
  {
    label: 'Audit Greenhouse job URL',
    prompt:
      'Audit this job posting URL for ATS tips: https://boards.greenhouse.io/vercel/jobs/123456',
  },
  {
    label: 'Test error state',
    prompt:
      'Run analyzeResumeMatch with resumeText "TRIGGER_ERROR" for targetRole "Frontend Engineer".',
  },
];

interface RawToolPart {
  type: string;
  toolCallId: string;
  state: ToolPartState;
  input?: Record<string, unknown>;
  output?: unknown;
  errorText?: string;
}

export function StreamingChat() {
  const { messages, sendMessage, status, stop, error } = useChat();
  const [input, setInput] = useState('');
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const isBusy = status === 'submitted' || status === 'streaming';

  // Determine whether the assistant has started emitting text or tool parts yet
  const lastMessage = messages[messages.length - 1];
  const hasAssistantContentStarted =
    lastMessage?.role === 'assistant' &&
    lastMessage.parts.some(
      (part) =>
        (part.type === 'text' && part.text.length > 0) ||
        part.type.startsWith('tool-')
    );

  const showThinkingIndicator =
    status === 'submitted' ||
    (status === 'streaming' && !hasAssistantContentStarted);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const container = scrollContainerRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior,
    });
    isAtBottomRef.current = true;
    setShowJumpToLatest(false);
  }, []);

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    const atBottom = distanceFromBottom <= 48;
    isAtBottomRef.current = atBottom;
    setShowJumpToLatest(!atBottom);
  }, []);

  useEffect(() => {
    if (isAtBottomRef.current) {
      scrollToBottom('auto');
    }
  }, [messages, showThinkingIndicator, scrollToBottom]);

  const handleSend = useCallback(
    async (textToSend?: string) => {
      const content = (textToSend ?? input).trim();
      if (!content || isBusy) return;
      if (!textToSend) {
        setInput('');
      }
      isAtBottomRef.current = true;
      await sendMessage({ text: content });
      inputRef.current?.focus();
    },
    [input, isBusy, sendMessage]
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void handleSend();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <div className="flex h-full min-h-[540px] flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-slate-100 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            ATS Resume Score Analyzer &amp; Career Copilot
          </h2>
          <p className="text-xs text-slate-400">
            Real-time streaming chat with structured ATS tool results
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
              isBusy
                ? 'bg-indigo-500/15 text-indigo-300'
                : 'bg-emerald-500/15 text-emerald-300'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isBusy ? 'animate-pulse bg-indigo-400' : 'bg-emerald-400'
              }`}
            />
            {isBusy ? 'Streaming' : 'Ready'}
          </span>
        </div>
      </div>

      {/* Messages area */}
      <div className="relative flex-1 overflow-hidden">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="h-full space-y-4 overflow-y-auto px-4 py-5 sm:px-6"
        >
          {messages.length === 0 && (
            <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center">
              <h3 className="text-base font-semibold text-slate-100">
                Paste your resume or job link to start
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                The Career Copilot will run structured ATS keyword matching,
                score your impact bullets, and surface prioritized fixes.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => void handleSend(item.prompt)}
                    className="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-indigo-500/50 hover:bg-slate-800"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => {
            const isUser = message.role === 'user';
            const hasVisibleContent = message.parts.some(
              (part) =>
                (part.type === 'text' && part.text.length > 0) ||
                part.type.startsWith('tool-')
            );

            // Hide empty assistant placeholder while thinking indicator is shown
            if (!isUser && !hasVisibleContent && showThinkingIndicator) {
              return null;
            }

            return (
              <div
                key={message.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm sm:max-w-[80%] ${
                    isUser
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-800 bg-slate-900/85 text-slate-100'
                  }`}
                >
                  <div className="space-y-2">
                    {message.parts.map((part, index) => {
                      if (part.type === 'text') {
                        if (!part.text) return null;
                        return (
                          <div
                            key={`${message.id}-text-${index}`}
                            className="whitespace-pre-wrap leading-relaxed"
                          >
                            {part.text}
                          </div>
                        );
                      }

                      if (part.type.startsWith('tool-')) {
                        const toolPart = part as unknown as RawToolPart;
                        const toolName = toolPart.type.replace(/^tool-/, '');
                        return (
                          <ToolResultCard
                            key={
                              toolPart.toolCallId ||
                              `${message.id}-tool-${index}`
                            }
                            toolName={toolName}
                            toolCallId={toolPart.toolCallId}
                            state={toolPart.state}
                            input={toolPart.input}
                            output={toolPart.output}
                            errorText={toolPart.errorText}
                          />
                        );
                      }

                      return null;
                    })}
                  </div>
                </div>
              </div>
            );
          })}

          {showThinkingIndicator && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-xs text-slate-300">
                <span className="h-2 w-2 animate-ping rounded-full bg-indigo-400" />
                <span>Analyzing request...</span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200"
            >
              {error.message || 'An error occurred while streaming the response.'}
            </div>
          )}
        </div>

        {showJumpToLatest && (
          <button
            type="button"
            onClick={() => scrollToBottom('smooth')}
            className="absolute bottom-4 right-5 rounded-full border border-slate-700 bg-slate-900/95 px-3 py-1.5 text-xs font-medium text-slate-200 shadow-lg transition-colors hover:bg-slate-800"
          >
            Jump to latest ↓
          </button>
        )}
      </div>

      {/* Input bar */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-800 bg-slate-900/70 p-3 sm:p-4"
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste your resume snippet, target role, or job URL..."
            className="flex-1 resize-none rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          {isBusy ? (
            <button
              type="button"
              onClick={() => stop()}
              className="rounded-xl border border-rose-500/40 bg-rose-500/20 px-4 py-2.5 text-sm font-medium text-rose-200 transition-colors hover:bg-rose-500/30"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
