import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { approveSubmission, rejectSubmission } from '@/lib/dao/submissions';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { profile } = await requireAdmin();
  const { id } = await params;
  const { action, notes } = await request.json();

  if (action === 'approve') {
    await approveSubmission(id, profile.id);
    return NextResponse.json({ success: true });
  }

  if (action === 'reject') {
    if (!notes || !notes.trim()) {
      return NextResponse.json({ error: 'Rejection requires a note' }, { status: 400 });
    }
    await rejectSubmission(id, profile.id, notes);
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
