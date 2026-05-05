'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import type { Category } from '@/lib/types';

interface FilterPanelProps {
  categories: Category[];
  currentQ?: string;
  currentCategory?: string;
  currentPricing?: string;
  currentPlatform?: string;
}

export function FilterPanel({
  categories,
  currentCategory,
  currentPricing,
  currentPlatform,
}: FilterPanelProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function setFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page');
    router.push(`/search?${params.toString()}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-gray-900 mb-2">Category</h3>
        <div className="space-y-1 max-h-64 overflow-y-auto">
          <button
            onClick={() => setFilter('category', '')}
            className={`block w-full text-left text-sm px-2 py-1 rounded ${
              !currentCategory ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilter('category', cat.slug)}
              className={`block w-full text-left text-sm px-2 py-1 rounded ${
                currentCategory === cat.slug
                  ? 'bg-indigo-50 text-indigo-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-gray-900 mb-2">Pricing</h3>
        <div className="space-y-1">
          {[
            { value: '', label: 'All' },
            { value: 'free', label: 'Free' },
            { value: 'freemium', label: 'Freemium' },
            { value: 'paid', label: 'Paid' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilter('pricing', opt.value)}
              className={`block w-full text-left text-sm px-2 py-1 rounded ${
                (currentPricing || '') === opt.value
                  ? 'bg-indigo-50 text-indigo-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-gray-900 mb-2">Platform</h3>
        <div className="space-y-1">
          {[
            { value: '', label: 'All' },
            { value: 'web', label: 'Web' },
            { value: 'mobile', label: 'Mobile' },
            { value: 'desktop', label: 'Desktop' },
            { value: 'api', label: 'API' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilter('platform', opt.value)}
              className={`block w-full text-left text-sm px-2 py-1 rounded ${
                (currentPlatform || '') === opt.value
                  ? 'bg-indigo-50 text-indigo-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {(currentCategory || currentPricing || currentPlatform) && (
        <button
          onClick={() => router.push('/search')}
          className="text-sm text-red-600 hover:text-red-700"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}
