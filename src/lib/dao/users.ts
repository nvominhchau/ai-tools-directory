import { createAdminClient } from '@/lib/supabase/admin';
import type { Profile, UserRole, UserStatus } from '@/lib/types';

export async function getUsers(
  page = 1,
  limit = 50,
  search?: string,
  role?: UserRole,
  status?: UserStatus
): Promise<{ users: Profile[]; total: number }> {
  const admin = createAdminClient();
  const offset = (page - 1) * limit;
  let query = admin.from('profiles').select('*', { count: 'exact' });

  if (search) {
    query = query.ilike('display_name', `%${search}%`);
  }
  if (role) {
    query = query.eq('role', role);
  }
  if (status) {
    query = query.eq('status', status);
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch users: ${error.message}`);
  return { users: data as Profile[], total: count || 0 };
}

export async function getUserById(id: string): Promise<Profile | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('profiles')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch user: ${error.message}`);
  return data as Profile | null;
}

export async function updateUserRole(
  userId: string,
  adminId: string,
  role: UserRole
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from('profiles').update({ role }).eq('id', userId);
  if (error) throw new Error(`Failed to update user role: ${error.message}`);

  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'change_role',
    target_type: 'user',
    target_id: userId,
    changes: { role },
  });
}

export async function suspendUser(
  userId: string,
  adminId: string,
  reason: string
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({ status: 'suspended', suspended_at: new Date().toISOString(), suspended_reason: reason })
    .eq('id', userId);
  if (error) throw new Error(`Failed to suspend user: ${error.message}`);

  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'suspend',
    target_type: 'user',
    target_id: userId,
    changes: { status: 'suspended', reason },
  });
}

export async function unsuspendUser(userId: string, adminId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({ status: 'active', suspended_at: null, suspended_reason: null })
    .eq('id', userId);
  if (error) throw new Error(`Failed to unsuspend user: ${error.message}`);

  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'unsuspend',
    target_type: 'user',
    target_id: userId,
    changes: { status: 'active' },
  });
}
