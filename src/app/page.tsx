import Link from 'next/link';
import { getCategories } from '@/lib/dao/categories';
import { getTrendingTools } from '@/lib/dao/tools';
import { ToolCard } from '@/components/tools/tool-card';
import { SearchBar } from '@/components/search/search-bar';

export default async function HomePage() {
  const [categories, trendingTools] = await Promise.all([
    getCategories(),
    getTrendingTools(12),
  ]);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
            Discover the Best AI Tools
          </h1>
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
            Browse AI-powered tools, apps, and services &mdash; curated, searchable, and always up to date.
          </p>
          <div className="max-w-xl mx-auto">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Browse by Category</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="p-4 bg-gray-50 rounded-xl text-center text-sm font-medium text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Tools */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Latest Tools</h2>
          <Link href="/search" className="text-sm text-indigo-600 hover:text-indigo-700">
            View all &rarr;
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {trendingTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
        {trendingTools.length === 0 && (
          <p className="text-center text-gray-500 py-8">No tools added yet.</p>
        )}
      </section>
    </div>
  );
}
