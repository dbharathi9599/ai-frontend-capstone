import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SettingsForm } from './SettingsForm';

describe('SettingsForm', () => {
  it('rejects whitespace-only and invalid prefix API keys', async () => {
    const onSave = vi.fn();
    render(<SettingsForm onSave={onSave} />);

    const input = screen.getByLabelText(/api key/i);
    fireEvent.change(input, { target: { value: '   invalid-key-12345   ' } });
    fireEvent.click(screen.getByRole('button', { name: /save settings/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/valid provider prefix/i);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('toggles API key visibility and submits valid trimmed values', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<SettingsForm onSave={onSave} />);

    const input = screen.getByLabelText(/api key/i) as HTMLInputElement;
    expect(input.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: /show api key/i }));
    expect(input.type).toBe('text');

    fireEvent.change(input, { target: { value: '  AIzaSyDummyValidKey12345  ' } });
    fireEvent.click(screen.getByRole('button', { name: /save settings/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        apiKey: 'AIzaSyDummyValidKey12345',
        model: 'gemini-2.0-flash',
      });
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/saved successfully/i);
  });
});
