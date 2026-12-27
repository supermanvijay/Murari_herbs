import type { Session, User } from '@supabase/supabase-js';
import {
  ensureSupabaseClient,
  isSupabasePublicConfigured,
} from './supabaseClient';

export type SupabaseAuthUser = User;

export function isSupabaseAuthConfigured(): boolean {
  return isSupabasePublicConfigured();
}

export async function getSupabaseSession(): Promise<Session | null> {
  const client = await ensureSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) return null;
  return data.session;
}

export function onSupabaseAuthStateChange(
  callback: (session: Session | null) => void
): () => void {
  let active = true;
  let unsubscribe: (() => void) | null = null;

  void ensureSupabaseClient().then((client) => {
    if (!active) return;
    if (!client) {
      callback(null);
      return;
    }

    void client.auth.getSession().then(({ data }) => {
      if (active) callback(data.session ?? null);
    });

    const { data: subscription } = client.auth.onAuthStateChange(
      (_event, session) => {
        if (active) callback(session ?? null);
      }
    );
    unsubscribe = () => subscription.subscription.unsubscribe();
  });

  return () => {
    active = false;
    unsubscribe?.();
  };
}

export async function signInWithSupabaseEmail(
  email: string,
  password: string
): Promise<Session | null> {
  const client = await ensureSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.'
    );
  }
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(error.message || 'Invalid email or password.');
  }
  return data.session;
}

export async function signUpWithSupabaseEmail(
  email: string,
  password: string
): Promise<{ session: Session | null; needsEmailConfirmation: boolean }> {
  const client = await ensureSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.'
    );
  }
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/#admin`,
    },
  });
  if (error) {
    throw new Error(error.message || 'Unable to create account.');
  }
  return {
    session: data.session ?? null,
    needsEmailConfirmation: !data.session,
  };
}

export async function sendSupabasePasswordReset(email: string): Promise<void> {
  const client = await ensureSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured.');
  }
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/#admin`,
  });
  if (error) {
    throw new Error(error.message || 'Could not send password reset email.');
  }
}

export async function supabaseSignOut(): Promise<void> {
  const client = await ensureSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

export async function supabaseAuthFetch(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const client = await ensureSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured.');
  }
  const { data, error } = await client.auth.getSession();
  const token = data.session?.access_token;
  if (error || !token) {
    throw new Error('Admin sign-in is required.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
