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
    category: 'Happy path',
    prompt:
      'Analyze this resume for a Senior Frontend Engineer role: "Built React and TypeScript web applications with Next.js and Tailwind CSS, reduced bundle size by 35% and improved accessibility across 120k monthly active users."',
  },
  {
    label: 'Audit Greenhouse job URL',
    category: 'Tool call',
    prompt:
      'Audit this job posting URL for ATS tips: https://boards.greenhouse.io/vercel/jobs/123456',
  },
  {
    label: 'Test 429 rate limit',
    category: 'Failure test',
    prompt: 'SIMULATE_429',
  },
  {
    label: 'Test mid-stream drop',
    category: 'Failure test',
    prompt: 'SIMULATE_MIDSTREAM_ERROR',
  },
];

function getMessageText(
  message: { parts?: Array<{ type: string; text?: string }>; content?: string } | undefined
): string {
  if (!message) return '';
  if (Array.isArray(message.parts)) {
    return message.parts
      .filter((p) => p.type === 'text' && typeof p.text === 'string')
      .map((p) => p.text ?? '')
      .join('')
      .trim();
  }
  return typeof message.content === 'string' ? message.content.trim() : '';
}

function getFriendlyErrorMessage(err: Error): string {
  const raw = err.message || 'An unexpected error occurred.';
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed?.error) return parsed.error;
  } catch {
    // Not JSON; fall through to raw message
  }
  if (raw.includes('429') || raw.toLowerCase().includes('rate limit')) {
    return 'Rate limit exceeded (429 Too Many Requests). Wait a moment and retry your last message.';
  }
  if (raw.includes('500')) {
    return 'Server error (500). The AI service could not complete this request.';
  }
  return raw;
}

export function StreamingChat() {
  const { messages, sendMessage, status, error, regenerate } = useChat();
  const [input, setInput] = useState('');
  const [isOffline, setIsOffline] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [dismissedErrorKey, setDismissedErrorKey] = useState<string | null>(null);
  const [userScrolledUp, setUserScrolledUp] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isStreaming = status === 'streaming' || status === 'submitted';
  const isSubmitted = status === 'submitted';

  useEffect(() => {
    const updateOnlineStatus = () => {
      setIsOffline(typeof navigator !== 'undefined' ? !navigator.onLine : false);
    };
    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    if (error) {
      setDismissedErrorKey(null);
      setIsRetrying(false);
    }
  }, [error]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  useEffect(() => {
    if (!userScrolledUp) {
      scrollToBottom(isStreaming ? 'auto' : 'smooth');
    }
  }, [messages, isStreaming, userScrolledUp, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setUserScrolledUp(distanceFromBottom > 80);
  };

  const handleSend = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming || isRetrying || isOffline) return;
    setDismissedErrorKey(null);
    setUserScrolledUp(false);
    setInput('');
    await sendMessage({ text: trimmed });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await handleSend(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend(input);
    }
  };

  const handleRetryLastMessage = async () => {
    if (isRetrying || isStreaming || isOffline) return;
    setIsRetrying(true);
    setDismissedErrorKey(null);
    try {
      await regenerate();
    } finally {
      setIsRetrying(false);
    }
  };

  const lastUserMessage = [...messages]
    .reverse()
    .find((m) => m.role === 'user');
  const lastUserText = getMessageText(lastUserMessage);
  const errorKey = error ? `${error.message}:${messages.length}` : null;
  const showErrorBanner = Boolean(error && errorKey !== dismissedErrorKey);

  const lastMessageIsUser =
    messages.length > 0 && messages[messages.length - 1].role === 'user';
  const showPendingSkeleton = isSubmitted && lastMessageIsUser;

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="shrink-0 border-b border-slate-800/80 bg-slate-950/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z" />
                <path d="M9 21h6" />
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-semibold text-slate-100">
                Career Copilot
              </h1>
              <p className="text-[11px] text-slate-400">
                Resume review, ATS audits &amp; interview prep
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOffline ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                Offline
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {isStreaming ? 'Streaming…' : 'Ready'}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Offline Banner */}
      {isOffline && (
        <div
          role="status"
          className="shrink-0 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200 transition-all duration-300"
        >
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
            <span>
              You appear to be offline. Reconnect to send messages or retry.
            </span>
          </div>
        </div>
      )}

      {/* Messages / Empty State */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6"
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {messages.length === 0 ? (
            <section
              aria-label="Career Copilot onboarding"
              className="my-auto rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl transition-all duration-300"
            >
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                AI Career Assistant
              </div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-50">
                What would you like to work on today?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Paste a resume snippet, share a Greenhouse or Lever job URL for
                an ATS audit, or test resilient error recovery with our built-in
                sabotage triggers.
              </p>

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={isStreaming || isOffline}
                    onClick={() => void handleSend(item.prompt)}
                    className="group flex flex-col items-start rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-left transition-all duration-200 hover:border-indigo-500/50 hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
                      {item.category}
                    </span>
                    <span className="mt-1 text-sm font-medium text-slate-100 group-hover:text-white">
                      {item.label}
                    </span>
                    <span className="mt-1 line-clamp-2 text-xs text-slate-400">
                      {item.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <div
                  key={message.id}
                  className={`flex w-full ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                      isUser
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'border border-slate-800 bg-slate-900/80 text-slate-100'
                    }`}
                  >
                    {Array.isArray(message.parts) && message.parts.length > 0 ? (
                      <div className="space-y-2.5">
                        {message.parts.map((part, idx) => {
                          if (part.type === 'text') {
                            return (
                              <p
                                key={idx}
                                className="whitespace-pre-wrap break-words"
                              >
                                {part.text}
                              </p>
                            );
                          }
                          if (part.type.startsWith('tool-')) {
                            const toolPart = part as unknown as {
                              type: string;
                              toolCallId?: string;
                              state?: ToolPartState;
                              input?: Record<string, unknown>;
                              output?: unknown;
                              errorText?: string;
                            };
                            const toolName = part.type.replace(/^tool-/, '');
                            const toolCallId =
                              toolPart.toolCallId || `tool-${idx}`;
                            return (
                              <ToolResultCard
                                key={toolCallId}
                                toolName={toolName}
                                toolCallId={toolCallId}
                                state={toolPart.state ?? 'output-available'}
                                input={toolPart.input}
                                output={toolPart.output}
                                errorText={toolPart.errorText}
                                onRetry={() => void handleRetryLastMessage()}
                              />
                            );
                          }
                          return null;
                        })}
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">
                        {getMessageText(
                          message as unknown as { content?: string }
                        )}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Layout-matched pending skeleton to prevent CLS */}
          {showPendingSkeleton && (
            <div
              aria-label="Generating response"
              className="flex w-full justify-start transition-all duration-300"
            >
              <div className="w-full max-w-[85%] rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3.5 sm:max-w-[78%]">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-400" />
                  <span>Career Copilot is thinking…</span>
                </div>
                <div className="mt-3 space-y-2">
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-800" />
                  <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-800" />
                  <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-800" />
                </div>
              </div>
            </div>
          )}

          {/* Calm Error Banner with Smart Retry */}
          {showErrorBanner && error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-500/30 bg-rose-950/40 p-4 text-sm text-rose-100 shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-semibold text-rose-200">
                    Response interrupted
                  </p>
                  <p className="text-xs leading-relaxed text-rose-200/90">
                    {getFriendlyErrorMessage(error)}
                  </p>
                  {lastUserText && (
                    <p className="mt-1.5 rounded-lg border border-rose-500/20 bg-slate-950/50 px-2.5 py-1.5 text-xs text-slate-300">
                      <span className="font-medium text-slate-400">
                        Last message:{' '}
                      </span>
                      <span className="line-clamp-2 break-words">
                        &ldquo;{lastUserText}&rdquo;
                      </span>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedErrorKey(errorKey)}
                  aria-label="Dismiss error"
                  className="rounded-lg p-1 text-rose-300/70 transition-colors hover:bg-rose-500/20 hover:text-rose-100"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isRetrying || isStreaming || isOffline}
                  onClick={() => void handleRetryLastMessage()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isRetrying ? 'Retrying…' : 'Retry last message'}
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedErrorKey(errorKey)}
                  className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/15"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Pinned Input Bar (Mobile Safari safe-area aware) */}
      <footer className="shrink-0 border-t border-slate-800/80 bg-slate-950/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-3xl items-end gap-2"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isOffline}
            placeholder={
              isOffline
                ? 'Offline — waiting for network connection…'
                : 'Ask Career Copilot about resumes, ATS tips, or interviews…'
            }
            aria-label="Message Career Copilot"
            className="max-h-36 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isStreaming || isRetrying || isOffline}
            className="inline-flex h-[44px] shrink-0 items-center justify-center rounded-xl bg-indigo-500 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
          >
            {isStreaming ? 'Sending…' : 'Send'}
          </button>
        </form>
      </footer>
    </div>
  );
}
