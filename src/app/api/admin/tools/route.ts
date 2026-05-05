import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createTool } from '@/lib/dao/tools';
import { validateToolForm } from '@/lib/validation';

export async function POST(request: Request) {
  await requireAdmin();
  const formData = await request.formData();
  const validation = validateToolForm(formData);
  if (!validation.valid || !validation.data) {
    return NextResponse.json({ error: 'Validation failed', errors: validation.errors }, { status: 400 });
  }
  const tool = await createTool(validation.data);
  return NextResponse.json({ success: true, id: tool.id }, { status: 201 });
}
