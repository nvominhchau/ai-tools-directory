import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getToolBySlug } from '@/lib/dao/tools';
import { Badge } from '@/components/ui/badge';

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function ToolDetailPage({ params }: Props) {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Link href="/search" className="text-sm text-indigo-600 hover:text-indigo-700 mb-6 inline-block">
        &larr; Back to search
      </Link>

      <div className="flex items-start gap-6 mb-8">
        {tool.logo_url && (
          <img src={tool.logo_url} alt={tool.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
        )}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{tool.name}</h1>
          <div className="flex flex-wrap gap-2 mb-3">
            {tool.category && <Badge variant="info">{tool.category.name}</Badge>}
            <Badge>{tool.pricing_model}</Badge>
          </div>
          <a href={tool.url} target="_blank" rel="noopener noreferrer" className="text-sm text-gray-500 hover:text-indigo-600">
            {tool.url} &rarr;
          </a>
        </div>
      </div>

      <p className="text-gray-700 mb-6 whitespace-pre-line">{tool.description}</p>

      <div className="grid grid-cols-2 gap-6 mb-8">
        <div>
          <h2 className="font-semibold text-gray-900 mb-2">Platforms</h2>
          <div className="flex flex-wrap gap-2">
            {tool.platform_web && <Badge>Web</Badge>}
            {tool.platform_mobile && <Badge>Mobile</Badge>}
            {tool.platform_desktop && <Badge>Desktop</Badge>}
            {tool.platform_api && <Badge>API</Badge>}
          </div>
        </div>
        {tool.use_cases.length > 0 && (
          <div>
            <h2 className="font-semibold text-gray-900 mb-2">Use Cases</h2>
            <ul className="list-disc list-inside text-sm text-gray-600">
              {tool.use_cases.map((uc) => (
                <li key={uc}>{uc}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {tool.tags.length > 0 && (
        <div className="mb-8">
          <h2 className="font-semibold text-gray-900 mb-2">Tags</h2>
          <div className="flex flex-wrap gap-2">
            {tool.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>
        </div>
      )}

      <a
        href={tool.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center font-medium rounded-lg transition-colors px-6 py-3 text-base bg-indigo-600 text-white hover:bg-indigo-700"
      >
        Visit {tool.name} &rarr;
      </a>
    </div>
  );
}
