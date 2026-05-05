import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createSubmission } from '@/lib/dao/submissions';
import { validateToolForm } from '@/lib/validation';

export async function POST(request: Request) {
  const userResult = await getCurrentUser();
  if (!userResult) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  if (userResult.profile?.status === 'suspended') {
    return NextResponse.json({ error: 'Account is suspended' }, { status: 403 });
  }

  const formData = await request.formData();
  const validation = validateToolForm(formData);

  if (!validation.valid || !validation.data) {
    return NextResponse.json({ error: 'Validation failed', errors: validation.errors }, { status: 400 });
  }

  try {
    const submission = await createSubmission(userResult.user.id, {
      name: validation.data.name,
      description: validation.data.description,
      url: validation.data.url,
      category_id: validation.data.category_id,
      pricing_model: validation.data.pricing_model,
      platform_web: validation.data.platform_web,
      platform_mobile: validation.data.platform_mobile,
      platform_desktop: validation.data.platform_desktop,
      platform_api: validation.data.platform_api,
      tags: validation.data.tags,
      use_cases: validation.data.use_cases,
      supported_languages: validation.data.supported_languages,
    });

    return NextResponse.json({ success: true, id: submission.id }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create submission';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
