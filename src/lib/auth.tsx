import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type React from 'react';

import { supabase } from './supabase';

export type Profile = { id: string; handle: string; display_name: string | null; color: string };

type Auth = {
  /** False until the saved session has been checked. */
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  /** Set when a sign-in link was expired or already used. */
  linkError: string | null;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  createProfile: (handle: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const g = globalThis as { __gemmyAuthCtx?: React.Context<Auth | null> };
const Ctx = (g.__gemmyAuthCtx ??= createContext<Auth | null>(null));

/** Where the sign-in link in the email sends you back to (this app, on this phone). */
const redirectTo = () => Linking.createURL('sign-in');

/** Pull tokens (or an error) out of a sign-in link, which puts them after # or ?. */
function readLink(url: string) {
  const params = new URLSearchParams(url.split('#')[1] ?? url.split('?')[1] ?? '');
  return {
    access: params.get('access_token'),
    refresh: params.get('refresh_token'),
    error: params.get('error_description'),
  };
}

const COLORS = ['#BFA6FF', '#FF9ACB', '#9FD8F0', '#FFD27A', '#A8E6B8'];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!supabase);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data } = await supabase.from('profiles').select('id, handle, display_name, color').eq('id', userId).maybeSingle();
    setProfile((data as Profile | null) ?? null);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session) await loadProfile(data.session.user.id);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s) loadProfile(s.user.id);
      else setProfile(null);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  // Opening the sign-in link from the email lands here, whether the app was closed or open.
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const handle = async (url: string | null) => {
      if (!url) return;
      const { access, refresh, error } = readLink(url);
      if (error) setLinkError(error.replace(/\+/g, ' '));
      if (!access || !refresh) return;
      const { error: e } = await client.auth.setSession({ access_token: access, refresh_token: refresh });
      setLinkError(e ? e.message : null);
    };
    Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => sub.remove();
  }, []);

  const value = useMemo<Auth>(
    () => ({
      ready,
      session,
      profile,
      linkError,
      sendCode: async (email) => {
        if (!supabase) throw new Error('Sync isn’t set up yet.');
        setLinkError(null);
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim().toLowerCase(),
          options: { emailRedirectTo: redirectTo() },
        });
        if (error) throw error;
      },
      verifyCode: async (email, code) => {
        if (!supabase) throw new Error('Sync isn’t set up yet.');
        const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
        if (error) throw error;
      },
      createProfile: async (handle, displayName) => {
        if (!supabase || !session) throw new Error('Sign in first.');
        const row = {
          id: session.user.id,
          handle: handle.trim().toLowerCase().replace(/^@/, ''),
          display_name: displayName.trim() || null,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        };
        const { error } = await supabase.from('profiles').insert(row);
        if (error) {
          if (error.code === '23505') throw new Error('That handle is taken. Try another.');
          if (error.code === '23514') throw new Error('Handles are 3–24 characters: letters, numbers, dots or underscores.');
          throw error;
        }
        setProfile(row);
      },
      signOut: async () => {
        await supabase?.auth.signOut();
        setProfile(null);
      },
    }),
    [ready, session, profile, linkError],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const a = useContext(Ctx);
  if (!a) throw new Error('useAuth must be used inside AuthProvider');
  return a;
}
