import { createServerSupabase } from '@/lib/supabase/server';
import type { SearchParams, SearchResult, Tool } from '@/lib/types';

export async function searchTools(params: SearchParams): Promise<SearchResult> {
  const supabase = await createServerSupabase();
  const { q, category, pricing, platform, page = 1, limit = 24 } = params;
  const offset = (page - 1) * limit;

  let query = supabase
    .from('tools')
    .select('*, category:categories(*)', { count: 'exact' });

  if (q && q.trim()) {
    // Use PostgreSQL full-text search with ILIKE fallback
    const tsquery = q.trim().split(/\s+/).map(w => `${w}:*`).join(' & ');
    query = query
      .or(`name.ilike.%${q.trim()}%,description.ilike.%${q.trim()}%`)
      .textSearch('search_vector', tsquery, {
        type: 'websearch',
        config: 'english',
      });
  }

  if (category) {
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', category)
      .single();
    if (cat) {
      query = query.eq('category_id', cat.id);
    }
  }

  if (pricing) {
    query = query.eq('pricing_model', pricing);
  }

  if (platform) {
    const platformCol = `platform_${platform}`;
    query = query.eq(platformCol, true);
  }

  if (!q || !q.trim()) {
    query = query.order('created_at', { ascending: false });
  }

  const { data, error, count } = await query.range(offset, offset + limit - 1);

  if (error) throw new Error(`Search failed: ${error.message}`);
  return {
    tools: (data as Tool[]) || [],
    total: count || 0,
    page,
    totalPages: Math.ceil((count || 0) / limit),
  };
}
