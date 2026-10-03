import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';

interface Profile {
  id: string;
  user_id: string | null;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    profile: null,
    loading: true,
  });

  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .or(`user_id.eq.${userId},id.eq.${userId}`)
      .maybeSingle();

    if (error) {
      console.error('Failed to fetch profile', error);
      return null;
    }

    return data as Profile | null;
  }, []);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const user = session?.user ?? null;

        if (user) {
          // Set the session immediately so protected routes don't bounce back to login
          setState((prev) => ({ user, session, profile: prev.user?.id === user.id ? prev.profile : null, loading: false }));
          setTimeout(async () => {
            const profile = await fetchProfile(user.id);
            setState((prev) => (prev.user?.id === user.id ? { ...prev, profile } : prev));
          }, 0);
        } else {
          setState({ user: null, session: null, profile: null, loading: false });
        }
      }
    );

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const user = session?.user ?? null;
      setState((prev) => (prev.session ? prev : { user, session, profile: null, loading: false }));
      if (user) {
        const profile = await fetchProfile(user.id);
        setState((prev) => (prev.user?.id === user.id ? { ...prev, profile } : prev));
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const signUp = async (email: string, password: string, metadata: { full_name: string; username: string }) => {
    const normalizedUsername = metadata.username.trim().toLowerCase();

    const { data: existingUsername } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', normalizedUsername)
      .maybeSingle();

    if (existingUsername) {
      return {
        data: null,
        error: { message: 'Username is already taken' },
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          ...metadata,
          username: normalizedUsername,
        },
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) {
      console.error('Signup failed', error);
    }

    return { data, error };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    return { data, error };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setState({ user: null, session: null, profile: null, loading: false });
    }
    return { error };
  };

  const resetPassword = async (email: string) => {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    return { data, error };
  };

  const updatePassword = async (password: string) => {
    const { data, error } = await supabase.auth.updateUser({ password });
    return { data, error };
  };

  const checkUsername = async (username: string): Promise<boolean> => {
    const { data } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username.toLowerCase())
      .maybeSingle();
    return !data;
  };

  return {
    ...state,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    checkUsername,
    isAuthenticated: !!state.session,
  };
}
