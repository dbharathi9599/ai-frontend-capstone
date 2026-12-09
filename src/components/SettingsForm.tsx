import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

const settingsSchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(16, 'API key must be at least 16 characters long')
    .regex(/^(sk-|AIza|sk-ant-)/, 'API key must start with a valid provider prefix (sk-, sk-ant-, or AIza)'),
  model: z.enum(['gpt-4o-mini', 'claude-3-5-sonnet', 'gemini-2.0-flash']),
});

export type SettingsFormValues = z.infer<typeof settingsSchema>;

interface SettingsFormProps {
  onSave: (values: SettingsFormValues) => Promise<void>;
  defaultValues?: Partial<SettingsFormValues>;
}

export function SettingsForm({ onSave, defaultValues }: SettingsFormProps) {
  const [showKey, setShowKey] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      apiKey: defaultValues?.apiKey ?? '',
      model: defaultValues?.model ?? 'gemini-2.0-flash',
    },
  });

  const onSubmit = async (data: SettingsFormValues) => {
    setStatusMessage(null);
    try {
      await onSave(data);
      setStatusMessage({ type: 'success', text: 'Settings saved successfully.' });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save settings.',
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="p-6 space-y-5 max-w-md border rounded-lg bg-white">
      <h2 className="text-lg font-semibold text-slate-900">AI Provider Settings</h2>

      <div>
        <label htmlFor="apiKey" className="block text-sm font-medium text-slate-700 mb-1">
          API Key
        </label>
        <div className="relative flex items-center">
          <input
            id="apiKey"
            type={showKey ? 'text' : 'password'}
            aria-invalid={Boolean(errors.apiKey)}
            aria-describedby={errors.apiKey ? 'apiKey-error' : undefined}
            {...register('apiKey')}
            className="border border-slate-300 p-2 pr-16 w-full rounded text-sm"
            placeholder="sk-... or AIza..."
          />
          <button
            type="button"
            onClick={() => setShowKey((prev) => !prev)}
            aria-label={showKey ? 'Hide API key' : 'Show API key'}
            className="absolute right-2 text-xs text-slate-600 hover:text-slate-900 px-2 py-1"
          >
            {showKey ? 'Hide' : 'Show'}
          </button>
        </div>
        {errors.apiKey && (
          <p id="apiKey-error" role="alert" className="text-red-600 text-xs mt-1">
            {errors.apiKey.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="model" className="block text-sm font-medium text-slate-700 mb-1">
          Default Model
        </label>
        <select
          id="model"
          aria-invalid={Boolean(errors.model)}
          {...register('model')}
          className="border border-slate-300 p-2 w-full rounded text-sm bg-white"
        >
          <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
          <option value="claude-3-5-sonnet">Claude 3.5 Sonnet</option>
          <option value="gpt-4o-mini">GPT-4o Mini</option>
        </select>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-slate-900 text-white px-4 py-2 rounded text-sm font-medium disabled:opacity-50"
      >
        {isSubmitting ? 'Saving...' : 'Save Settings'}
      </button>

      {statusMessage && (
        <p
          role="alert"
          className={statusMessage.type === 'success' ? 'text-emerald-700 text-sm' : 'text-red-600 text-sm'}
        >
          {statusMessage.text}
        </p>
      )}
    </form>
  );
}
