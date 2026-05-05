import { createAdminClient } from '@/lib/supabase/admin';
import { generateDedupKey } from '@/lib/auth';

interface IngestedToolInput {
  name: string;
  description?: string;
  url: string;
  tags?: string[];
  source_id: string;
  raw_data?: Record<string, unknown>;
}

export async function ingestTools(sourceId: string, tools: IngestedToolInput[]): Promise<{
  inserted: number;
  duplicates: number;
  errors: number;
}> {
  const admin = createAdminClient();
  let inserted = 0;
  let duplicates = 0;
  let errors = 0;

  for (const tool of tools) {
    // Validate required fields
    if (!tool.name || !tool.url) {
      await admin.from('scrape_logs').insert({
        source_id: sourceId,
        tool_name: tool.name || '(missing name)',
        error_message: `Skipping tool with missing ${!tool.name ? 'name' : 'url'}`,
      });
      errors++;
      continue;
    }

    try {
      const dedupKey = generateDedupKey(tool.name, tool.url);

      const [{ data: existingIngested }, { data: existingTools }] = await Promise.all([
        admin.from('ingested_tools').select('id').eq('dedup_key', dedupKey).maybeSingle(),
        admin.from('tools').select('id').or(`url.eq.${tool.url},name.eq.${tool.name}`).maybeSingle(),
      ]);

      if (existingIngested || existingTools) {
        duplicates++;
        continue;
      }

      const { error } = await admin.from('ingested_tools').insert({
        name: tool.name,
        description: tool.description || '',
        url: tool.url,
        tags: tool.tags || [],
        source_id: tool.source_id,
        raw_data: tool.raw_data || {},
        dedup_key: dedupKey,
        status: 'pending',
        pricing_model: 'free',
      });

      if (error) {
        await admin.from('scrape_logs').insert({
          source_id: sourceId,
          tool_name: tool.name,
          error_message: error.message,
        });
        errors++;
      } else {
        inserted++;
      }
    } catch (err) {
      await admin.from('scrape_logs').insert({
        source_id: sourceId,
        tool_name: tool.name,
        error_message: err instanceof Error ? err.message : 'Unknown error',
      });
      errors++;
    }
  }

  const runStatus = errors > inserted ? 'partial' : 'success';
  await admin.from('ingestion_sources').update({
    last_run_at: new Date().toISOString(),
    last_run_status: runStatus,
  }).eq('id', sourceId);

  if (inserted > 0) {
    try {
      await admin.rpc('increment_source_count', { source_id: sourceId, count: inserted });
    } catch {
      // RPC may not exist yet; non-critical
    }
  }

  return { inserted, duplicates, errors };
}
