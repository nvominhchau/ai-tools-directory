import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminCtx = await requireAdmin();
  const { id } = await params;
  const formData = await request.formData();
  const action = formData.get('action') as string;

  const admin = createAdminClient();

  if (action === 'approve') {
    const { data: item } = await admin.from('ingested_tools').select('*').eq('id', id).single();
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const slug = (item.slug || item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '-' + Date.now().toString(36);

    await admin.from('tools').insert({
      name: item.name, slug, description: item.description, url: item.url,
      category_id: item.category_id, pricing_model: item.pricing_model,
      platform_web: item.platform_web, platform_mobile: item.platform_mobile,
      platform_desktop: item.platform_desktop, platform_api: item.platform_api,
      tags: item.tags, use_cases: item.use_cases,
      supported_languages: item.supported_languages, source: 'ingested',
    });

    await admin.from('ingested_tools').update({ status: 'approved' }).eq('id', id);
    await admin.from('audit_log').insert({
      admin_id: adminCtx.profile.id,
      action: 'approve_ingested',
      target_type: 'ingested',
      target_id: id,
      changes: { status: 'approved' },
    });

    return NextResponse.redirect(new URL('/admin/ingested', request.url));
  }

  if (action === 'discard') {
    await admin.from('ingested_tools').update({ status: 'discarded' }).eq('id', id);
    await admin.from('audit_log').insert({
      admin_id: adminCtx.profile.id,
      action: 'discard_ingested',
      target_type: 'ingested',
      target_id: id,
      changes: { status: 'discarded' },
    });
    return NextResponse.redirect(new URL('/admin/ingested', request.url));
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
