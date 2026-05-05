import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { updateUserRole, suspendUser, unsuspendUser } from '@/lib/dao/users';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const formData = await request.formData();
  const action = formData.get('action') as string;

  if (action === 'promote') { await updateUserRole(id, admin.profile.id, 'admin'); }
  else if (action === 'demote') { await updateUserRole(id, admin.profile.id, 'submitter'); }
  else if (action === 'suspend') { await suspendUser(id, admin.profile.id, 'Suspended by admin'); }
  else if (action === 'unsuspend') { await unsuspendUser(id, admin.profile.id); }
  else { return NextResponse.json({ error: 'Invalid action' }, { status: 400 }); }

  return NextResponse.redirect(new URL(`/admin/users/${id}`, request.url));
}
