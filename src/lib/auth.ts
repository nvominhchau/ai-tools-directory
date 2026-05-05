import { createServerSupabase } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export async function getSession() {
  const supabase = await createServerSupabase();
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

export async function getCurrentUser() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  return { user, profile };
}

export async function requireAuth() {
  const result = await getCurrentUser();
  if (!result) {
    redirect('/login');
  }
  return result;
}

export async function requireAdmin() {
  const result = await requireAuth();
  if (result.profile?.role !== 'admin') {
    redirect('/');
  }
  return { ...result, profile: result.profile! };
}

export function generateDedupKey(name: string, url: string): string {
  const normalizedName = name.toLowerCase().trim();
  const normalizedUrl = url.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
  return `${normalizedName}::${normalizedUrl}`;
}
