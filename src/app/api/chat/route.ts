import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from 'ai';
import { chatModel, SYSTEM_PROMPT } from '@/lib/ai-config';
import { tools } from '@/lib/tools';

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
      tools,
      stopWhen: stepCountIs(5),
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error('[Chat API Error]', error);
    return Response.json(
      { error: 'Failed to process chat request.' },
      { status: 500 }
    );
  }
}
