import { createAdminClient } from '@/lib/supabase/admin';

export async function getAuditLogs(
  page = 1,
  limit = 50,
  adminId?: string
): Promise<{ logs: Array<Record<string, unknown>>; total: number }> {
  const admin = createAdminClient();
  const offset = (page - 1) * limit;
  let query = admin.from('audit_log').select('*', { count: 'exact' });

  if (adminId) {
    query = query.eq('admin_id', adminId);
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch audit logs: ${error.message}`);
  return { logs: data, total: count || 0 };
}

export async function getDashboardStats(): Promise<{
  totalTools: number;
  totalUsers: number;
  pendingSubmissions: number;
  pendingIngested: number;
  totalSources: number;
  activeSources: number;
}> {
  const admin = createAdminClient();

  const [tools, users, submissions, ingested, sources, activeSources] = await Promise.all([
    admin.from('tools').select('id', { count: 'exact', head: true }),
    admin.from('profiles').select('id', { count: 'exact', head: true }),
    admin.from('tool_submissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('ingested_tools').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('ingestion_sources').select('id', { count: 'exact', head: true }),
    admin.from('ingestion_sources').select('id', { count: 'exact', head: true }).eq('status', 'active'),
  ]);

  return {
    totalTools: tools.count || 0,
    totalUsers: users.count || 0,
    pendingSubmissions: submissions.count || 0,
    pendingIngested: ingested.count || 0,
    totalSources: sources.count || 0,
    activeSources: activeSources.count || 0,
  };
}
