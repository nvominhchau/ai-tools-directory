import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  await requireAdmin();
  const formData = await request.formData();
  const admin = createAdminClient();

  const { error } = await admin.from('categories').insert({
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description') || '',
    sort_order: parseInt(String(formData.get('sort_order') || '0'), 10),
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.redirect(new URL('/admin/categories', request.url));
}
