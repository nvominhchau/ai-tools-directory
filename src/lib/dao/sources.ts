import { createAdminClient } from '@/lib/supabase/admin';
import type { IngestionSource, SourceStatus } from '@/lib/types';

export async function getSources(): Promise<IngestionSource[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ingestion_sources')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch sources: ${error.message}`);
  return data as IngestionSource[];
}

export async function getSourceById(id: string): Promise<IngestionSource | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ingestion_sources')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch source: ${error.message}`);
  return data as IngestionSource | null;
}

export async function createSource(
  name: string,
  sourceType: string,
  config: Record<string, unknown> = {},
  schedule: string = 'manual'
): Promise<IngestionSource> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ingestion_sources')
    .insert({ name, source_type: sourceType, config, schedule })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to create source: ${error.message}`);
  return data as IngestionSource;
}

export async function updateSource(
  id: string,
  updates: { name?: string; config?: Record<string, unknown>; status?: SourceStatus; schedule?: string }
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from('ingestion_sources')
    .update(updates)
    .eq('id', id);

  if (error) throw new Error(`Failed to update source: ${error.message}`);
}

export async function deleteSource(id: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from('ingestion_sources').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete source: ${error.message}`);
}

export async function getSourceLogs(
  sourceId: string,
  limit = 50
): Promise<Array<{
  id: string;
  tool_name: string | null;
  status_code: number | null;
  error_message: string | null;
  created_at: string;
}>> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('scrape_logs')
    .select('id, tool_name, status_code, error_message, created_at')
    .eq('source_id', sourceId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch source logs: ${error.message}`);
  return data;
}
