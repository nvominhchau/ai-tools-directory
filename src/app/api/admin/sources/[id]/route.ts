import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { updateSource, deleteSource } from '@/lib/dao/sources';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const formData = await request.formData();
  const action = formData.get('action') as string;

  if (action === 'pause') { await updateSource(id, { status: 'paused' }); }
  else if (action === 'resume') { await updateSource(id, { status: 'active' }); }
  else if (action === 'delete') { await deleteSource(id); return NextResponse.redirect(new URL('/admin/sources', request.url)); }
  else if (action === 'run') {
    const origin = new URL(request.url).origin;
    await fetch(`${origin}/api/ingest/sources/${id}/run`, {
      headers: { 'Authorization': `Bearer ${process.env.CRON_SECRET}` },
    });
  }
  else { return NextResponse.json({ error: 'Invalid action' }, { status: 400 }); }

  return NextResponse.redirect(new URL(`/admin/sources/${id}`, request.url));
}
