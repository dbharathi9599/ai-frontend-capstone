# ATS Resume Score Analyzer & Career Copilot

An AI-powered Career Copilot built with **Next.js 14**, **Vercel AI SDK v5** (`ai` ^5.0.0, `@ai-sdk/react` ^2.0.0, `@ai-sdk/google` ^2.0.0), **Zod**, and **Tailwind CSS**.

---

## FE-08: Error States, Empty States & Edge Cases

### 1. Failure Inventory & Error Boundaries
- **Route-level Error Boundaries**:
  - `src/app/error.tsx` (root App Router boundary) and `src/app/chat/error.tsx` (`/chat` route boundary) catch unexpected client/render errors.
  - Both render calm, accessible recovery UIs with error message/digest details, a `reset()` retry action, and navigation back to `/`.
- **API Input & Upstream Error Handling (`src/app/api/chat/route.ts`)**:
  - Malformed JSON or missing/empty `messages` arrays return structured `400` JSON responses.
  - Whitespace-only user messages are rejected with `400` on the server and guarded against on the client.
  - Upstream rate-limit (`429`) and server (`500`) errors are normalized into structured JSON error payloads.

### 2. Retry Choreography (`src/components/StreamingChat.tsx`)
- When `useChat` enters an `error` state (network drop, `429`, `500`, or mid-stream failure), a calm banner (`transition-all duration-300`) explains **what failed** and previews **which last user message** will be retried.
- **Retry last message** invokes `regenerate()` to resend the last user turn without duplicating it in the message list, guarded by `isRetrying` and `isStreaming` flags to prevent double-clicks.
- Users can also **Dismiss** the banner or wait for network reconnection when offline.

### 3. Empty State, Pending Skeleton & Mobile Safari Fixes
- **Designed First-Run Empty State**: Explains Career Copilot's capabilities and provides one-click starter prompt pills (happy path resume analysis, Greenhouse URL tool call, `SIMULATE_429`, and `SIMULATE_MIDSTREAM_ERROR`).
- **Layout-Matched Pending Skeleton**: Renders a skeleton matching the assistant message bubble dimensions while `status === 'submitted'` to eliminate CLS when tokens arrive.
- **Mobile Safari & Edge Cases**:
  - Uses `h-[100dvh]`, `min-h-0`, and `pb-[max(0.75rem,env(safe-area-inset-bottom))]` so the mobile Safari keyboard and home indicator never obscure the pinned input bar.
  - Uses `overscroll-contain` on the scrollable chat container so rubber-band overscroll does not fight smart auto-scroll.
  - Tracks `navigator.onLine` (`online`/`offline` listeners) to disable submissions and display an offline status banner when disconnected.

### 4. Sabotage & Edge-Case Testing Triggers
Send any of the following in `/chat` (or click the starter pills in the empty state):
- `SIMULATE_429` — Returns a `429 Too Many Requests` JSON error with `Retry-After: 5`.
- `SIMULATE_500` — Returns a `500 Internal Server Error` JSON error.
- `SIMULATE_MIDSTREAM_ERROR` — Streams initial assistant text chunks, then drops mid-stream to test partial-output recovery and retry.
- **Offline throttling** — Toggle Chrome DevTools Network → Offline to verify the offline banner and disabled send/retry controls.

---

## FE-07: Tool Results & Structured Output in the UI

Server-side tools are defined in `src/lib/tools.ts`, wired into `streamText` in `src/app/api/chat/route.ts` with `stopWhen: stepCountIs(5)`, and rendered in `src/components/StreamingChat.tsx` using `src/components/ToolResultCard.tsx`.

### UI Tool Part States

Every typed tool part (`part.type.startsWith('tool-')`) renders a distinct, smooth-transitioning (`transition-all duration-200`) state in `ToolResultCard`:

1. **`input-streaming`** — Animated skeleton with live argument preview as the model streams parameters.
2. **`input-available`** — Active execution indicator displaying the validated inputs being processed.
3. **`output-available`** — Structured ATS Match Score Card (overall score ring, keyword coverage & impact bars, matched/missing skill badges, and prioritized findings table) or Job URL Audit Card.
4. **`output-error`** — Recoverable error card explaining what went wrong and how to adjust the input.
