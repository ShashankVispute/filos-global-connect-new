import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type UITheme = 'light' | 'dark' | 'system';

const applyTheme = (theme: UITheme) => {
  const root = document.documentElement;
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', isDark);
};

export const useUITheme = (theme: UITheme | null | undefined) => {
  useEffect(() => {
    if (!theme) return;
    applyTheme(theme);
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyTheme('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);
};

export const setUIThemeForProfile = async (profileId: string, theme: UITheme) => {
  applyTheme(theme);
  await supabase.from('profiles').update({ ui_theme: theme } as any).eq('id', profileId);
};