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

  if (action === 'update') {
    const tagsStr = (formData.get('tags') as string) || '';
    const useCasesStr = (formData.get('use_cases') as string) || '';
    const langsStr = (formData.get('supported_languages') as string) || '';

    const { error } = await admin.from('ingested_tools').update({
      name: formData.get('name'),
      description: formData.get('description'),
      url: formData.get('url'),
      category_id: formData.get('category_id') || null,
      pricing_model: formData.get('pricing_model'),
      platform_web: formData.get('platform_web') === 'true',
      platform_mobile: formData.get('platform_mobile') === 'true',
      platform_desktop: formData.get('platform_desktop') === 'true',
      platform_api: formData.get('platform_api') === 'true',
      tags: tagsStr ? tagsStr.split(',').map((t: string) => t.trim()).filter(Boolean) : [],
      use_cases: useCasesStr ? useCasesStr.split(',').map((u: string) => u.trim()).filter(Boolean) : [],
      supported_languages: langsStr ? langsStr.split(',').map((l: string) => l.trim()).filter(Boolean) : ['English'],
    }).eq('id', id);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.redirect(new URL(`/admin/ingested/${id}`, request.url));
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
