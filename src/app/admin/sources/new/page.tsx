'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

const defaultConfigs: Record<string, string> = {
  github: JSON.stringify({ query: "topic:machine-learning stars:>100", maxRepos: 30 }, null, 2),
  producthunt: JSON.stringify({ topic: "ai", maxPosts: 30, apiToken: "your-api-token" }, null, 2),
  directory: JSON.stringify({
    targetUrl: "https://example.com/ai-tools",
    selector: "div.tool-item",
    nameSelector: "h3 a",
    urlSelector: "a",
    descSelector: "p"
  }, null, 2),
};

export default function NewSourcePage() {
  const [sourceType, setSourceType] = useState('github');

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Add Ingestion Source</h1>

      <form action="/api/admin/sources" method="POST" className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <Input name="name" label="Source Name" required placeholder="e.g., GitHub Trending" />

        <Select
          name="source_type"
          label="Source Type"
          required
          options={[
            { value: 'github', label: 'GitHub Trending' },
            { value: 'producthunt', label: 'Product Hunt' },
            { value: 'directory', label: 'Directory Scraper' },
          ]}
          onChange={(e) => setSourceType(e.target.value)}
        />

        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">Config (JSON)</label>
          <textarea
            name="config"
            rows={10}
            defaultValue={defaultConfigs[sourceType]}
            key={sourceType}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
          />
          <p className="text-xs text-gray-500">
            {sourceType === 'github' && 'GitHub search query. Use "maxRepos" to control count, "query" for custom search.'}
            {sourceType === 'producthunt' && 'Requires a Product Hunt API token. Get one at producthunt.com.'}
            {sourceType === 'directory' && 'Scrapes a public HTML page. Set targetUrl, CSS selectors for tool items, name, and URL.'}
          </p>
        </div>

        <Select
          name="schedule"
          label="Schedule"
          options={[
            { value: 'manual', label: 'Manual only' },
            { value: '0 6 * * *', label: 'Daily at 6 AM UTC' },
            { value: '0 */12 * * *', label: 'Every 12 hours' },
          ]}
        />

        <div className="flex gap-4 pt-4">
          <Button type="submit">Create Source</Button>
          <a href="/admin/sources" className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">
            Cancel
          </a>
        </div>
      </form>
    </div>
  );
}
