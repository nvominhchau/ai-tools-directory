import Link from 'next/link';
import { getCategories } from '@/lib/dao/categories';

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">All Categories</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="p-6 bg-white border border-gray-200 rounded-xl hover:border-indigo-300 hover:shadow-sm transition-all"
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-2">{cat.name}</h2>
            {cat.description && (
              <p className="text-sm text-gray-600">{cat.description}</p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
