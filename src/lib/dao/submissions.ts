import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabase } from '@/lib/supabase/server';
import type { ToolSubmission } from '@/lib/types';

export async function getSubmissions(
  status?: string,
  page = 1,
  limit = 50
): Promise<{ submissions: ToolSubmission[]; total: number }> {
  const admin = createAdminClient();
  const offset = (page - 1) * limit;
  let query = admin
    .from('tool_submissions')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error, count } = await query.range(offset, offset + limit - 1);
  if (error) throw new Error(`Failed to fetch submissions: ${error.message}`);
  return { submissions: data, total: count || 0 };
}

export async function getSubmissionById(id: string): Promise<ToolSubmission | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('tool_submissions')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch submission: ${error.message}`);
  return data;
}

export async function getUserSubmissions(userId: string): Promise<ToolSubmission[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('tool_submissions')
    .select('*')
    .eq('submitter_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch user submissions: ${error.message}`);
  return data;
}

export async function createSubmission(
  submitterId: string,
  formData: Record<string, unknown>
): Promise<ToolSubmission> {
  const admin = createAdminClient();
  const dedupKey = `${String(formData.name).toLowerCase().trim()}::${String(formData.url).toLowerCase().trim()}`;

  const { data, error } = await admin
    .from('tool_submissions')
    .insert({
      ...formData,
      submitter_id: submitterId,
      dedup_key: dedupKey,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to submit tool: ${error.message}`);
  return data;
}

export async function approveSubmission(id: string, adminId: string): Promise<void> {
  const admin = createAdminClient();

  const { data: submission } = await admin
    .from('tool_submissions')
    .select('*')
    .eq('id', id)
    .single();

  if (!submission) throw new Error('Submission not found');

  const slug = (submission.slug || submission.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '-' + Date.now().toString(36);
  await admin.from('tools').insert({
    name: submission.name,
    slug,
    description: submission.description,
    url: submission.url,
    category_id: submission.category_id,
    pricing_model: submission.pricing_model,
    platform_web: submission.platform_web,
    platform_mobile: submission.platform_mobile,
    platform_desktop: submission.platform_desktop,
    platform_api: submission.platform_api,
    tags: submission.tags,
    use_cases: submission.use_cases,
    supported_languages: submission.supported_languages,
    screenshot_url: submission.screenshot_url,
    logo_url: submission.logo_url,
    source: 'submitted',
  });

  await admin.from('tool_submissions').update({ status: 'approved' }).eq('id', id);

  await admin.rpc('increment_submission_count', { user_id: submission.submitter_id });

  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'approve',
    target_type: 'submission',
    target_id: id,
    changes: { status: 'approved' },
  });
}

export async function rejectSubmission(id: string, adminId: string, notes: string): Promise<void> {
  const admin = createAdminClient();
  await admin.from('tool_submissions').update({ status: 'rejected', review_notes: notes }).eq('id', id);

  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'reject',
    target_type: 'submission',
    target_id: id,
    changes: { status: 'rejected', notes },
  });
}
