'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Category } from '@/lib/types';

interface IngestedItem {
  id: string;
  name: string;
  url: string;
  description: string;
  category_id: string | null;
  pricing_model: string;
  platform_web: boolean;
  platform_mobile: boolean;
  platform_desktop: boolean;
  platform_api: boolean;
  tags: string[];
  use_cases: string[];
  supported_languages: string[];
  status: string;
  source_id: string | null;
}

export function IngestedDetail({ item, categories }: { item: IngestedItem; categories: Category[] }) {
  const [editing, setEditing] = useState(false);
  const category = categories.find((c) => c.id === item.category_id);
  const isPending = item.status === 'pending';

  if (editing) {
    return (
      <form action={`/api/admin/ingested/${item.id}`} method="POST" className="space-y-6">
        <input type="hidden" name="action" value="update" />

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Edit Tool Data</h2>

          <Input name="name" label="Name" defaultValue={item.name} required />
          <Input name="url" label="URL" type="url" defaultValue={item.url} required />

          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              name="description"
              rows={4}
              defaultValue={item.description || ''}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          <Select
            name="category_id"
            label="Category"
            defaultValue={item.category_id || ''}
            placeholder="Select a category"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />

          <Select
            name="pricing_model"
            label="Pricing Model"
            defaultValue={item.pricing_model}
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
                    defaultChecked={(item as any)[`platform_${p}`]}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </label>
              ))}
            </div>
          </fieldset>

          <Input name="tags" label="Tags (comma-separated)" defaultValue={item.tags?.join(', ') || ''} />
          <Input name="use_cases" label="Use Cases (comma-separated)" defaultValue={item.use_cases?.join(', ') || ''} />
          <Input name="supported_languages" label="Languages (comma-separated)" defaultValue={item.supported_languages?.join(', ') || 'English'} />

          <div className="flex gap-3 pt-4">
            <Button type="submit">Save Changes</Button>
            <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div />
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>Edit</Button>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm text-gray-500">Name</dt>
            <dd className="font-medium">{item.name}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">URL</dt>
            <dd className="break-all">
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">
                {item.url}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Category</dt>
            <dd>{category?.name || 'None'}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Pricing</dt>
            <dd><Badge>{item.pricing_model}</Badge></dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Source</dt>
            <dd>{item.source_id || 'Unknown'}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Status</dt>
            <dd><Badge variant={isPending ? 'warning' : item.status === 'approved' ? 'success' : 'danger'}>{item.status}</Badge></dd>
          </div>
          <div className="col-span-2">
            <dt className="text-sm text-gray-500">Description</dt>
            <dd className="mt-1 whitespace-pre-line">{item.description || 'No description'}</dd>
          </div>
          {item.tags?.length > 0 && (
            <div className="col-span-2">
              <dt className="text-sm text-gray-500">Tags</dt>
              <dd className="flex flex-wrap gap-1 mt-1">
                {item.tags.map((t: string) => <Badge key={t}>{t}</Badge>)}
              </dd>
            </div>
          )}
          <div className="col-span-2">
            <dt className="text-sm text-gray-500">Platforms</dt>
            <dd className="flex gap-1 mt-1">
              {item.platform_web && <Badge>Web</Badge>}
              {item.platform_mobile && <Badge>Mobile</Badge>}
              {item.platform_desktop && <Badge>Desktop</Badge>}
              {item.platform_api && <Badge>API</Badge>}
            </dd>
          </div>
        </dl>
      </div>

      {isPending && (
        <form action={`/api/admin/ingested/${item.id}`} method="POST" className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Actions</h2>
          <div className="flex gap-3">
            <button
              type="submit"
              name="action"
              value="approve"
              className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Approve &amp; Publish
            </button>
            <button
              type="submit"
              name="action"
              value="discard"
              className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors"
            >
              Discard
            </button>
          </div>
        </form>
      )}
    </>
  );
}
