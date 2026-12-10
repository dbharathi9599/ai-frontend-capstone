import { expect, test } from '@playwright/test';

test('primary chat flow submits a prompt and renders mocked AI response', async ({ page }) => {
  await page.route('**/api/chat', async (route) => {
    const sseBody = [
      'data: {"type":"start","messageId":"msg-e2e-1"}\n\n',
      'data: {"type":"text-start","id":"text-1"}\n\n',
      'data: {"type":"text-delta","id":"text-1","delta":"Your resume shows strong React and TypeScript alignment."}\n\n',
      'data: {"type":"text-end","id":"text-1"}\n\n',
      'data: {"type":"finish"}\n\n',
      'data: [DONE]\n\n',
    ].join('');

    await route.fulfill({
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'x-vercel-ai-ui-message-stream': 'v1',
      },
      body: sseBody,
    });
  });

  await page.goto('/chat');

  const promptInput = page.getByPlaceholder(/ask career copilot/i);
  await expect(promptInput).toBeVisible();

  await promptInput.fill('Analyze my React and TypeScript resume');
  await page.getByRole('button', { name: /^send$/i }).click();

  await expect(
    page.getByText('Analyze my React and TypeScript resume')
  ).toBeVisible();
  await expect(
    page.getByText(/your resume shows strong react and typescript alignment/i)
  ).toBeVisible();
});
