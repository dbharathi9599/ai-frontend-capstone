# Workflow Comparison: Vague Prompt vs. Precise Spec-Driven Prompt

For this drill, I built an **API Key & Model Settings Form** for my ATS Resume Score Analyzer frontend (`SettingsForm.tsx`). I ran two completely separate sessions on separate git branches (`feat/settings-vague` and `feat/settings-precise`) so context from round one wouldn't leak into round two.

## What Changed Between Round 1 and Round 2

### 1. Correctness & Validation
In Round 1 (`feat/settings-vague`), I gave a single lazy prompt: *"Build a React settings form where users can enter their API key, pick an AI model, and save settings."* The model generated a basic `<form>` using raw `useState` hooks and standard HTML `required` attributes. It let me submit whitespace-only API keys (`"   "`), didn't check key prefixes (like `sk-` or `AIza`), and had no loading or error states if the save request failed.

In Round 2 (`feat/settings-precise`), I referenced my existing project stack (`react-hook-form`, `zod`, and Tailwind CSS), specified exact validation rules, and asked the model to write unit tests and run them before finishing. The resulting component properly trims whitespace, validates key formats, and disables the submit button while saving.

### 2. Accessibility & Edge Cases
Comparing the git diff between the two branches showed clear gaps in Round 1:
- **Missing labels & ARIA attributes:** Round 1 used placeholder text instead of `<label htmlFor="...">` elements, and error messages were plain `<p>` tags without `role="alert"` or `aria-invalid`.
- **Exposed secrets:** Round 1 rendered the API key in a plain `type="text"` input, leaving the key visible on screen without a show/hide toggle.
- **Unmounted state updates:** Round 1 didn't handle rapid double-clicks on the Save button, triggering duplicate network calls. Round 2 used `isSubmitting` from `react-hook-form` to lock the button immediately.

### 3. Time & Review Effort
Round 1 took about **4 minutes** to generate, which felt fast at first, but I spent another **25 minutes** manually spotting missing labels, fixing broken validation, and wiring up error states. Round 2 took roughly **11 minutes** upfront because I had to write a clear spec and wait for the test suite (`vitest`) to run—but once it finished, the diff needed almost zero manual fixes. End-to-end, the structured workflow saved around **15 minutes** and caught bugs before I even opened the browser.

## Project Rules Added to CLAUDE.md
Based on the mistakes caught in Round 1, I added three concrete rules to `CLAUDE.md` for the rest of my capstone build:
1. **Forms & Validation:** All forms must use `react-hook-form` with a `zod` schema—never raw `useState` per input or native browser validation alone.
2. **Accessibility:** Every form input must pair a `<label htmlFor="...">` with an `id`, include `aria-invalid` on error, and render error text inside an element with `role="alert"`.
3. **Sensitive Fields:** API keys and tokens must default to `type="password"` with an accessible show/hide toggle button (`aria-label`) and trim leading/trailing whitespace before validation.
