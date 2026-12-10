import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from 'ai';
import { chatModel, SYSTEM_PROMPT } from '@/lib/ai-config';
import { tools } from '@/lib/tools';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

function extractMessageText(message: UIMessage | undefined): string {
  if (!message) return '';
  if (Array.isArray(message.parts)) {
    return message.parts
      .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
      .map((part) => part.text)
      .join(' ')
      .trim();
  }
  const legacyContent = (message as unknown as { content?: unknown }).content;
  return typeof legacyContent === 'string' ? legacyContent.trim() : '';
}

export async function POST(req: Request) {
  try {
    let body: { messages?: UIMessage[] } | null = null;
    try {
      body = await req.json();
    } catch {
      return Response.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const messages = body?.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      return Response.json(
        { error: 'Invalid request body: a non-empty messages array is required.' },
        { status: 400 }
      );
    }

    const lastMessage = messages[messages.length - 1];
    const lastText = extractMessageText(lastMessage);

    if (lastMessage?.role === 'user' && !lastText) {
      return Response.json(
        { error: 'Message cannot be empty or whitespace only.' },
        { status: 400 }
      );
    }

    // FE-08 Sabotage / edge-case testing triggers
    if (lastText.includes('SIMULATE_429')) {
      return Response.json(
        {
          error:
            'Rate limit exceeded (429 Too Many Requests). Please wait a moment and retry your last message.',
          code: 'RATE_LIMIT',
        },
        { status: 429, headers: { 'Retry-After': '5' } }
      );
    }

    if (lastText.includes('SIMULATE_500')) {
      return Response.json(
        {
          error:
            'Upstream AI provider error (500 Internal Server Error). Please retry your last message.',
          code: 'SERVER_ERROR',
        },
        { status: 500 }
      );
    }

    if (lastText.includes('SIMULATE_MIDSTREAM_ERROR')) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const sendChunk = (payload: Record<string, unknown>) => {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
            );
          };

          sendChunk({ type: 'start' });
          sendChunk({ type: 'text-start', id: 'sim-midstream-1' });
          sendChunk({
            type: 'text-delta',
            id: 'sim-midstream-1',
            delta:
              'Reviewing your career profile and preparing tailored recommendations... ',
          });

          await new Promise((resolve) => setTimeout(resolve, 350));

          sendChunk({
            type: 'error',
            errorText:
              'Simulated mid-stream connection drop while generating response.',
          });
          controller.error(
            new Error('Simulated mid-stream connection drop while generating response.')
          );
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'x-vercel-ai-ui-message-stream': 'v1',
        },
      });
    }

    const result = streamText({
      model: chatModel,
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
      tools,
      stopWhen: stepCountIs(5),
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error('[Chat API Error]', error);
    const message =
      error instanceof Error ? error.message : 'Failed to process chat request.';
    const isRateLimit =
      message.includes('429') ||
      message.toLowerCase().includes('rate limit') ||
      message.toLowerCase().includes('quota');

    return Response.json(
      {
        error: isRateLimit
          ? 'Rate limit reached with AI provider. Please retry shortly.'
          : message,
      },
      { status: isRateLimit ? 429 : 500 }
    );
  }
}
