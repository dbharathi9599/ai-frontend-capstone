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

export function StreamingChat() {
  const { messages, sendMessage, status, stop, error } = useChat();
  const [input, setInput] = useState('');
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const isBusy = status === 'submitted' || status === 'streaming';

  // Determine whether the assistant has started emitting text tokens yet
  const lastMessage = messages[messages.length - 1];
  const hasAssistantTextStarted =
    lastMessage?.role === 'assistant' &&
    lastMessage.parts.some(
      (part) => part.type === 'text' && part.text.length > 0
    );

  // Show thinking indicator before the first token arrives
  const showThinkingIndicator =
    status === 'submitted' ||
    (status === 'streaming' && !hasAssistantTextStarted);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior,
    });
  }, []);

  // Track user scroll position: pin only when at the bottom, release immediately on scroll up
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const threshold = 48;
    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distanceFromBottom <= threshold;

    isAtBottomRef.current = atBottom;
    setShowJumpToLatest(!atBottom);
  }, []);

  // Smart auto-scroll when new messages or streamed tokens arrive
  useEffect(() => {
    if (isAtBottomRef.current) {
      scrollToBottom('auto');
    }
  }, [messages, status, scrollToBottom]);

  // Re-focus input when streaming stops or completes
  useEffect(() => {
    if (!isBusy) {
      inputRef.current?.focus();
    }
  }, [isBusy]);

  const handleJumpToLatest = () => {
    isAtBottomRef.current = true;
    setShowJumpToLatest(false);
    scrollToBottom('smooth');
  };

  const submitPrompt = async () => {
    const trimmed = input.trim();
    if (!trimmed || isBusy) return;

    setInput('');
    isAtBottomRef.current = true;
    setShowJumpToLatest(false);
    await sendMessage({ text: trimmed });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await submitPrompt();
  };

  const handleKeyDown = async (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      await submitPrompt();
    }
  };

  const handleStop = () => {
    stop();
  };

  return (
    <section
      aria-label="Streaming AI Chat"
      className="relative flex h-[calc(100dvh-10rem)] min-h-[480px] max-h-[820px] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm"
    >
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
            AI Career Copilot
          </h2>
          <p className="text-xs text-slate-500">
            Powered by Gemini 2.5 Flash • Real-time streaming
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            isBusy
              ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
              : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isBusy ? 'animate-pulse bg-amber-500' : 'bg-emerald-500'
            }`}
          />
          {status === 'submitted'
            ? 'Thinking'
            : status === 'streaming'
            ? 'Streaming'
            : 'Ready'}
        </span>
      </header>

      {/* Scrollable Message List */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:px-6"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-4">
            <div className="max-w-md space-y-2">
              <p className="text-sm font-medium text-slate-700 sm:text-base">
                Ask anything about resumes, interview prep, or software engineering
              </p>
              <p className="text-xs text-slate-500 sm:text-sm">
                Responses stream token-by-token. You can stop generation anytime
                and continue the conversation.
              </p>
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isUser = message.role === 'user';
            const hasText = message.parts.some(
              (part) => part.type === 'text' && part.text.length > 0
            );

            // Hide empty assistant placeholder while thinking indicator is shown
            if (!isUser && !hasText && showThinkingIndicator) {
              return null;
            }

            return (
              <div
                key={message.id}
                className={`flex flex-col ${
                  isUser ? 'items-end' : 'items-start'
                }`}
              >
                <span className="mb-1 px-1 text-[11px] font-medium text-slate-500">
                  {isUser ? 'You' : 'AI Copilot'}
                </span>
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[78%] ${
                    isUser
                      ? 'rounded-br-sm bg-slate-900 text-white shadow-sm'
                      : 'rounded-bl-sm border border-slate-200 bg-white text-slate-900 shadow-sm'
                  }`}
                >
                  {message.parts.map((part, index) => {
                    switch (part.type) {
                      case 'text':
                        return (
                          <span
                            key={`${message.id}-part-${index}`}
                            className="whitespace-pre-wrap break-words"
                          >
                            {part.text}
                          </span>
                        );
                      default:
                        return null;
                    }
                  })}
                </div>
              </div>
            );
          })
        )}

        {/* Thinking indicator before first token */}
        {showThinkingIndicator && (
          <div className="flex flex-col items-start" aria-live="polite">
            <span className="mb-1 px-1 text-[11px] font-medium text-slate-500">
              AI Copilot
            </span>
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
              <span className="flex items-center gap-1" aria-hidden="true">
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
              </span>
              <span>Thinking...</span>
            </div>
          </div>
        )}

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            Something went wrong while streaming the response. Please try again.
          </div>
        )}
      </div>

      {/* Jump to latest button when user scrolls up */}
      {showJumpToLatest && (
        <div className="pointer-events-none absolute bottom-24 left-0 right-0 flex justify-center px-4 sm:bottom-20">
          <button
            type="button"
            onClick={handleJumpToLatest}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-md backdrop-blur transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            <span>Jump to latest</span>
            <span aria-hidden="true">↓</span>
          </button>
        </div>
      )}

      {/* Mobile-friendly Responsive Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-200 bg-white p-3 sm:p-4"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label htmlFor="chat-input" className="sr-only">
            Message AI Copilot
          </label>
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isBusy}
            placeholder={
              isBusy
                ? 'Generating response... Click Stop to interrupt.'
                : 'Type your message... (Enter to send, Shift+Enter for new line)'
            }
            className="min-h-[44px] w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
          />

          <div className="flex shrink-0 items-center justify-end gap-2">
            {isBusy ? (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-red-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-400 sm:w-auto"
              >
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
              >
                Send
              </button>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
