import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { updateTool, deleteTool } from '@/lib/dao/tools';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const body = await request.json();
  await updateTool(id, body);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  await deleteTool(id);
  return NextResponse.json({ success: true });
}
