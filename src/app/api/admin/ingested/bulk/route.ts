import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  const adminCtx = await requireAdmin();
  const { action, ids } = await request.json();

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: 'No tool IDs provided' }, { status: 400 });
  }

  const admin = createAdminClient();

  if (action === 'approve') {
    let approved = 0;
    const errors: string[] = [];

    for (const id of ids) {
      const { data: item } = await admin.from('ingested_tools').select('*').eq('id', id).single();
      if (!item) { errors.push(`Not found: ${id}`); continue; }

      const slug = (item.slug || item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '-' + Date.now().toString(36);

      const { error: insertErr } = await admin.from('tools').insert({
        name: item.name, slug, description: item.description, url: item.url,
        category_id: item.category_id, pricing_model: item.pricing_model,
        platform_web: item.platform_web, platform_mobile: item.platform_mobile,
        platform_desktop: item.platform_desktop, platform_api: item.platform_api,
        tags: item.tags, use_cases: item.use_cases,
        supported_languages: item.supported_languages, source: 'ingested',
      });

      if (insertErr) {
        errors.push(`${item.name}: ${insertErr.message}`);
        continue;
      }

      await admin.from('ingested_tools').update({ status: 'approved' }).eq('id', id);
      await admin.from('audit_log').insert({
        admin_id: adminCtx.profile.id,
        action: 'bulk_approve_ingested',
        target_type: 'ingested',
        target_id: id,
        changes: { status: 'approved' },
      });
      approved++;
    }

    return NextResponse.json({ approved, errors });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
