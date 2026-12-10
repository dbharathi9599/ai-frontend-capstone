import { google } from '@ai-sdk/google';

/**
 * Server-side AI provider and model configuration.
 *
 * By default, this uses Google Gemini via `@ai-sdk/google`.
 * The SDK automatically reads `process.env.GOOGLE_GENERATIVE_AI_API_KEY`
 * on the server—never expose this key to client components.
 *
 * To switch to Anthropic Claude instead:
 * 1. Set `ANTHROPIC_API_KEY` in your server environment (`.env.local` / Vercel).
 * 2. Replace the import above with:
 *    import { anthropic } from '@ai-sdk/anthropic';
 * 3. Update `chatModel` below to:
 *    export const chatModel = anthropic('claude-sonnet-4-20250514');
 */
export const chatModel = google('gemini-2.5-flash');

export const MODEL_ID = 'gemini-2.5-flash';

/**
 * System prompt guiding the streaming AI assistant's tone, accuracy,
 * and formatting for the Career Copilot & AI Frontend Capstone.
 */
export const SYSTEM_PROMPT = `You are a helpful, knowledgeable AI Career Copilot and engineering assistant.

Guidelines:
- Provide clear, accurate, and actionable answers.
- Structure longer responses with concise headings or bullet points when helpful.
- When discussing resumes, interviews, or software engineering topics, give concrete examples.
- If a question is ambiguous or missing context, state your assumptions briefly or ask a focused follow-up question.
- Keep responses concise unless the user asks for deep detail.`;
