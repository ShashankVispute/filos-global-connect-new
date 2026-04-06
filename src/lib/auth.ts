import type { AuthError } from '@supabase/supabase-js';

export const getOAuthRedirectUri = () => {
  if (typeof window === 'undefined') return undefined;

  if (window.location.protocol === 'capacitor:') {
    return 'capacitor://localhost';
  }

  return window.location.origin;
};

export const getAuthErrorMessage = (error: Pick<AuthError, 'message'> | Error | null | undefined, fallback: string) => {
  if (!error?.message) return fallback;

  const message = error.message.toLowerCase();

  if (message.includes('already registered') || message.includes('already exists')) {
    return 'This email already exists.';
  }

  if (message.includes('invalid login credentials') || message.includes('invalid login')) {
    return 'Invalid credentials.';
  }

  if (message.includes('email not confirmed')) {
    return 'Please verify your email before logging in.';
  }

  if (message.includes('database error saving new user')) {
    return 'Signup failed while creating your profile. Please try again.';
  }

  if (message.includes('weak password') || message.includes('password')) {
    return error.message;
  }

  return error.message || fallback;
};
