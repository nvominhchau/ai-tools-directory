import Link from 'next/link';
import { searchTools } from '@/lib/search';
import { getCategories } from '@/lib/dao/categories';
import { ToolCard } from '@/components/tools/tool-card';
import { FilterPanel } from '@/components/search/filter-panel';
import type { PricingModel } from '@/lib/types';

interface Props {
  searchParams: Promise<{
    q?: string;
    category?: string;
    pricing?: string;
    platform?: string;
    page?: string;
  }>;
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const { q, category, pricing, platform, page: pageStr } = params;

  const page = parseInt(pageStr || '1', 10);
  const result = await searchTools({
    q,
    category,
    pricing: pricing as PricingModel | undefined,
    platform: platform as 'web' | 'mobile' | 'desktop' | 'api' | undefined,
    page,
    limit: 24,
  });

  const categories = await getCategories();

  const appliedFilters: string[] = [];
  if (q) appliedFilters.push(`"${q}"`);
  if (category) appliedFilters.push(`Category: ${category}`);
  if (pricing) appliedFilters.push(pricing);
  if (platform) appliedFilters.push(platform);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex gap-8">
        <aside className="w-64 shrink-0">
          <FilterPanel
            categories={categories}
            currentQ={q}
            currentCategory={category}
            currentPricing={pricing}
            currentPlatform={platform}
          />
        </aside>

        <div className="flex-1 min-w-0">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {q ? `Results for "${q}"` : 'All AI Tools'}
            </h1>
            <p className="text-sm text-gray-500">
              {result.total} tool{result.total !== 1 ? 's' : ''} found
              {appliedFilters.length > 0 && (
                <span> &middot; Filters: {appliedFilters.join(', ')}</span>
              )}
            </p>
          </div>

          {result.tools.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {result.tools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>

              {result.totalPages > 1 && (
                <div className="flex justify-center gap-2">
                  {page > 1 && (
                    <Link
                      href={`/search?${new URLSearchParams({ ...params, page: String(page - 1) })}`}
                      className="px-4 py-2 text-sm bg-white border rounded-lg hover:bg-gray-50"
                    >
                      Previous
                    </Link>
                  )}
                  <span className="px-4 py-2 text-sm text-gray-500">
                    Page {result.page} of {result.totalPages}
                  </span>
                  {page < result.totalPages && (
                    <Link
                      href={`/search?${new URLSearchParams({ ...params, page: String(page + 1) })}`}
                      className="px-4 py-2 text-sm bg-white border rounded-lg hover:bg-gray-50"
                    >
                      Next
                    </Link>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <p className="text-gray-500 mb-4">No tools found matching your search.</p>
              <div className="text-sm text-gray-400 space-y-1">
                <p>Try broadening your search:</p>
                <p>- Remove some filters</p>
                <p>- Use more general keywords</p>
                <p>- <Link href="/submit" className="text-indigo-600 hover:underline">Submit a tool</Link> that you know about</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
