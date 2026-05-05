import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Tool } from '@/lib/types';

const pricingColor: Record<string, 'success' | 'warning' | 'default'> = {
  free: 'success',
  freemium: 'warning',
  paid: 'default',
};

export function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link href={`/tools/${tool.slug}`}>
      <Card className="p-5 h-full hover:border-indigo-300 transition-colors group">
        <div className="flex items-start gap-3 mb-3">
          {tool.logo_url && (
            <img
              src={tool.logo_url}
              alt={tool.name}
              className="w-10 h-10 rounded-lg object-cover shrink-0"
            />
          )}
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 truncate group-hover:text-indigo-600 transition-colors">
              {tool.name}
            </h3>
            <p className="text-xs text-gray-500 truncate">{tool.url}</p>
          </div>
        </div>
        <p className="text-sm text-gray-600 line-clamp-2 mb-3">{tool.description}</p>
        <div className="flex flex-wrap gap-1.5">
          {tool.category && (
            <Badge variant="info">{tool.category.name}</Badge>
          )}
          <Badge variant={pricingColor[tool.pricing_model] || 'default'}>
            {tool.pricing_model}
          </Badge>
          {tool.platform_web && <Badge>Web</Badge>}
          {tool.platform_api && <Badge>API</Badge>}
          {tool.platform_mobile && <Badge>Mobile</Badge>}
        </div>
        {tool.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {tool.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="text-xs text-gray-400">#{tag}</span>
            ))}
          </div>
        )}
      </Card>
    </Link>
  );
}
