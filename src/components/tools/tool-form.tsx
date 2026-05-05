'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Category } from '@/lib/types';

interface ToolFormProps {
  categories: Category[];
  userStatus?: 'active' | 'suspended';
  mode?: 'submit' | 'admin_create';
}

export function ToolForm({ categories, userStatus, mode = 'submit' }: ToolFormProps) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (userStatus === 'suspended') {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Account Suspended</h1>
        <p className="text-gray-600">
          Your account has been suspended and you cannot submit new tools at this time.
          Please contact an administrator for more information.
        </p>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    const formData = new FormData(e.currentTarget);

    const apiUrl = mode === 'admin_create' ? '/api/admin/tools' : '/api/submit';
    const res = await fetch(apiUrl, {
      method: 'POST',
      body: formData,
    });

    const json = await res.json();

    if (!res.ok) {
      setError(json.error || 'Failed to submit');
    } else {
      setSuccess(mode === 'admin_create' ? 'Tool created successfully!' : 'Tool submitted successfully! It will be reviewed by our team.');
      e.currentTarget.reset();
    }

    setSubmitting(false);
  }

  if (success) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Submitted!</h1>
        <p className="text-gray-600 mb-6">{success}</p>
        <Button onClick={() => { setSuccess(''); router.push('/search'); }}>
          Browse tools
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">
        {mode === 'admin_create' ? 'Add New Tool' : 'Submit a Tool'}
      </h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <Input label="Tool Name *" name="name" required placeholder="e.g., Midjourney" />

      <Input
        label="Website URL *"
        name="url"
        type="url"
        required
        placeholder="https://example.com"
      />

      <div className="space-y-1">
        <label className="block text-sm font-medium text-gray-700">Description *</label>
        <textarea
          name="description"
          required
          rows={4}
          placeholder="Describe what this tool does and what makes it useful..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      </div>

      <Select
        label="Category *"
        name="category_id"
        required
        placeholder="Select a category"
        options={categories.map((c) => ({ value: c.id, label: c.name }))}
      />

      <Select
        label="Pricing Model *"
        name="pricing_model"
        required
        options={[
          { value: 'free', label: 'Free' },
          { value: 'freemium', label: 'Freemium' },
          { value: 'paid', label: 'Paid' },
        ]}
      />

      <fieldset>
        <legend className="block text-sm font-medium text-gray-700 mb-2">Platforms</legend>
        <div className="flex flex-wrap gap-4">
          {[
            { value: 'web', label: 'Web' },
            { value: 'mobile', label: 'Mobile' },
            { value: 'desktop', label: 'Desktop' },
            { value: 'api', label: 'API' },
          ].map((p) => (
            <label key={p.value} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name={`platform_${p.value}`}
                value="true"
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>

      <Input label="Tags (comma-separated)" name="tags" placeholder="e.g., image-generation, art, creative" />
      <Input label="Use Cases (comma-separated)" name="use_cases" placeholder="e.g., Creating digital art, Concept visualization" />
      <Input label="Supported Languages (comma-separated)" name="supported_languages" placeholder="English" />

      <div className="flex gap-4">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit Tool'}
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
