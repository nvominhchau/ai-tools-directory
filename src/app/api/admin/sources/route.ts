import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createSource } from '@/lib/dao/sources';

export async function POST(request: Request) {
  await requireAdmin();
  const formData = await request.formData();
  const source = await createSource(
    String(formData.get('name')),
    String(formData.get('source_type')),
    JSON.parse(String(formData.get('config') || '{}')),
    String(formData.get('schedule') || 'manual')
  );
  return NextResponse.redirect(new URL(`/admin/sources/${source.id}`, request.url));
}
