# Project Rules & Engineering Standards

## Tech Stack
- React 18 + TypeScript + Vite
- Tailwind CSS for styling
- `react-hook-form` + `zod` for form state and validation
- Vitest + React Testing Library for component tests

## Mandatory Component Rules (Updated after FE-03)
1. **Forms & Validation:** All forms must use `react-hook-form` with a `zod` schema—never raw `useState` per input or native browser validation alone.
2. **Accessibility:** Every form input must pair a `<label htmlFor="...">` with an `id`, include `aria-invalid` on error, and render error text inside an element with `role="alert"`.
3. **Sensitive Fields:** API keys and tokens must default to `type="password"` with an accessible show/hide toggle button (`aria-label`) and trim leading/trailing whitespace before validation.
4. **Verification Loop:** Before marking any UI feature complete, write unit tests covering valid submission, empty/whitespace input, and API error states, and verify they pass.
