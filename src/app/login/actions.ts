'use server';

import { createServerSupabase } from '@/lib/supabase/server';
import { headers } from 'next/headers';

interface LoginState {
  error: string;
  success: string;
}

export async function signIn(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = formData.get('email') as string;
  const redirectTo = (formData.get('redirectTo') as string) || '/';

  if (!email) return { error: 'Email is required', success: '' };

  const supabase = await createServerSupabase();
  const origin = (await headers()).get('origin') || 'http://localhost:3000';

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?redirect_to=${encodeURIComponent(redirectTo)}`,
    },
  });

  if (error) return { error: error.message, success: '' };
  return { error: '', success: 'Check your email for the magic link' };
}
