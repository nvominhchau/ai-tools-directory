import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ingestTools } from '@/lib/ingest/pipeline';
import { fetchGitHubTrending } from '@/lib/ingest/sources/github';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: sources } = await admin
    .from('ingestion_sources')
    .select('*')
    .eq('status', 'active')
    .neq('schedule', 'manual');

  if (!sources?.length) {
    return NextResponse.json({ message: 'No active scheduled sources' });
  }

  const results: Array<{ source: string; inserted: number; duplicates: number; errors: number }> = [];

  for (const source of sources) {
    try {
      let tools: Array<{ name: string; description: string; url: string; tags: string[] }> = [];

      switch (source.source_type) {
        case 'github':
          tools = await fetchGitHubTrending(source.config as any);
          break;
        case 'producthunt': {
          const { fetchProductHunt } = await import('@/lib/ingest/sources/producthunt');
          tools = await fetchProductHunt(source.config as any);
          break;
        }
        case 'directory': {
          const { scrapeDirectory } = await import('@/lib/ingest/sources/directory');
          tools = await scrapeDirectory(source.config as any);
          break;
        }
        default:
          await admin.from('scrape_logs').insert({
            source_id: source.id,
            error_message: `Unknown source type: ${source.source_type}`,
          });
          continue;
      }

      const result = await ingestTools(source.id, tools.map(t => ({ ...t, source_id: source.id })));
      results.push({ source: source.name, ...result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      await admin.from('scrape_logs').insert({ source_id: source.id, error_message: message });
      await admin.from('ingestion_sources').update({
        last_run_status: 'failed',
        last_run_at: new Date().toISOString(),
      }).eq('id', source.id);
      results.push({ source: source.name, inserted: 0, duplicates: 0, errors: 1 });
    }
  }

  return NextResponse.json({ results });
}
