import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ingestTools } from '@/lib/ingest/pipeline';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (authHeader !== `Bearer ${cronSecret}`) {
    const { requireAdmin } = await import('@/lib/auth');
    try { await requireAdmin(); } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const { id } = await params;
  const admin = createAdminClient();

  const { data: source } = await admin
    .from('ingestion_sources')
    .select('*')
    .eq('id', id)
    .single();

  if (!source) return NextResponse.json({ error: 'Source not found' }, { status: 404 });

  try {
    let tools: Array<{ name: string; description: string; url: string; tags: string[] }> = [];

    switch (source.source_type) {
      case 'github': {
        const { fetchGitHubTrending } = await import('@/lib/ingest/sources/github');
        tools = await fetchGitHubTrending(source.config as any);
        break;
      }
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
        return NextResponse.json({ error: `Unknown source type: ${source.source_type}` }, { status: 400 });
    }

    const result = await ingestTools(source.id, tools.map(t => ({ ...t, source_id: source.id })));
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    await admin.from('scrape_logs').insert({ source_id: source.id, error_message: message });
    await admin.from('ingestion_sources').update({
      last_run_status: 'failed',
      last_run_at: new Date().toISOString(),
    }).eq('id', source.id);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
