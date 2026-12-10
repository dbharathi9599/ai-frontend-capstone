import { convertToModelMessages, streamText, type UIMessage } from 'ai';
import { chatModel, SYSTEM_PROMPT } from '@/lib/ai-config';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const messages: UIMessage[] | undefined = body?.messages;

    if (!Array.isArray(messages)) {
      return Response.json(
        { error: 'Invalid request body: messages array is required.' },
        { status: 400 }
      );
    }

    const result = streamText({
      model: chatModel,
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error('Chat API error:', error);
    return Response.json(
      { error: 'Failed to generate streaming response.' },
      { status: 500 }
    );
  }
}
