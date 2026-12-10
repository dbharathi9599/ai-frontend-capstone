import Link from 'next/link';
import { StreamingChat } from '@/components/StreamingChat';

export const metadata = {
  title: 'Streaming AI Chat | ATS Resume Score Analyzer & Career Copilot',
  description:
    'Real-time streaming AI chat assistant powered by Vercel AI SDK and Google Gemini.',
};

export default function ChatPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Streaming AI Chat
          </h1>
          <p className="text-sm text-slate-600">
            Interactive Career Copilot with token-by-token streaming and stop
            control.
          </p>
        </div>
        <Link
          href="/"
          className="text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          ← Back to Home
        </Link>
      </div>

      <StreamingChat />
    </div>
  );
}
