import { notFound } from 'next/navigation';
import { getCategoryBySlug } from '@/lib/dao/categories';
import { getToolsByCategory } from '@/lib/dao/tools';
import { ToolCard } from '@/components/tools/tool-card';

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const { tools } = await getToolsByCategory(slug);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">{category.name}</h1>
      {category.description && (
        <p className="text-gray-600 mb-8">{category.description}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
      {tools.length === 0 && (
        <p className="text-center text-gray-500 py-8">No tools in this category yet.</p>
      )}
    </div>
  );
}
