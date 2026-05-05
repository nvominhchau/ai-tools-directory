'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Category } from '@/lib/types';

interface ToolItem {
  id: string;
  name: string;
  slug: string;
  url: string;
  description: string;
  category_id: string | null;
  category: Category | null;
  pricing_model: string;
  platform_web: boolean;
  platform_mobile: boolean;
  platform_desktop: boolean;
  platform_api: boolean;
  tags: string[];
  use_cases: string[];
  supported_languages: string[];
  source: string;
  created_at: string;
}

export function ToolsEditForm({ tool, categories }: { tool: ToolItem; categories: Category[] }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState('');

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const formData = new FormData(e.currentTarget);
    const res = await fetch(`/api/admin/tools/${tool.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formData.get('name'),
        description: formData.get('description'),
        url: formData.get('url'),
        category_id: formData.get('category_id') || null,
        pricing_model: formData.get('pricing_model'),
        platform_web: formData.get('platform_web') === 'true',
        platform_mobile: formData.get('platform_mobile') === 'true',
        platform_desktop: formData.get('platform_desktop') === 'true',
        platform_api: formData.get('platform_api') === 'true',
        tags: String(formData.get('tags') || '').split(',').map(t => t.trim()).filter(Boolean),
        use_cases: String(formData.get('use_cases') || '').split(',').map(t => t.trim()).filter(Boolean),
        supported_languages: String(formData.get('supported_languages') || '').split(',').map(t => t.trim()).filter(Boolean),
      }),
    });

    if (res.ok) {
      setMessage('Changes saved.');
      router.refresh();
    } else {
      const json = await res.json();
      setMessage(json.error || 'Failed to save');
    }
    setSaving(false);
  }

  async function handleDelete() {
    if (!confirm('Delete this tool permanently?')) return;
    setDeleting(true);
    const res = await fetch(`/api/admin/tools/${tool.id}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/admin/tools');
      router.refresh();
    } else {
      const json = await res.json();
      setMessage(json.error || 'Failed to delete');
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {message && (
        <div className={`px-4 py-3 rounded-lg text-sm ${message.includes('saved') ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
          {message}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Tool Details</h2>
          <div className="flex gap-2 text-xs text-gray-500">
            <span>Slug: {tool.slug}</span>
            <span>&middot;</span>
            <span>Source: <Badge>{tool.source}</Badge></span>
            <span>&middot;</span>
            <span>Created: {new Date(tool.created_at).toLocaleDateString()}</span>
          </div>
        </div>

        <Input name="name" label="Name" defaultValue={tool.name} required />
        <Input name="url" label="URL" type="url" defaultValue={tool.url} required />

        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <textarea
            name="description"
            rows={4}
            defaultValue={tool.description || ''}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>

        <Select
          name="category_id"
          label="Category"
          defaultValue={tool.category_id || ''}
          placeholder="Select a category"
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
        />

        <Select
          name="pricing_model"
          label="Pricing Model"
          defaultValue={tool.pricing_model}
          options={[
            { value: 'free', label: 'Free' },
            { value: 'freemium', label: 'Freemium' },
            { value: 'paid', label: 'Paid' },
          ]}
        />

        <fieldset>
          <legend className="block text-sm font-medium text-gray-700 mb-2">Platforms</legend>
          <div className="flex flex-wrap gap-4">
            {['web', 'mobile', 'desktop', 'api'].map((p) => (
              <label key={p} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name={`platform_${p}`}
                  value="true"
                  defaultChecked={(tool as any)[`platform_${p}`]}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </label>
            ))}
          </div>
        </fieldset>

        <Input name="tags" label="Tags (comma-separated)" defaultValue={tool.tags?.join(', ') || ''} />
        <Input name="use_cases" label="Use Cases (comma-separated)" defaultValue={tool.use_cases?.join(', ') || ''} />
        <Input name="supported_languages" label="Languages (comma-separated)" defaultValue={tool.supported_languages?.join(', ') || 'English'} />
      </div>

      <div className="flex items-center justify-between">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
        <Button type="button" variant="danger" onClick={handleDelete} disabled={deleting}>
          {deleting ? 'Deleting...' : 'Delete Tool'}
        </Button>
      </div>
    </form>
  );
}
