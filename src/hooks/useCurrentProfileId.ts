import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Returns the current authenticated user's profile ID.
 * All data-fetching hooks should use this instead of hardcoded IDs.
 */
export function useCurrentProfileId() {
  const [profileId, setProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const resolve = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user || cancelled) {
        setLoading(false);
        return;
      }

      const userId = session.user.id;

      // The trigger sets id = user_id, so we can query by either
      const { data } = await supabase
        .from('profiles')
        .select('id')
        .or(`user_id.eq.${userId},id.eq.${userId}`)
        .maybeSingle();

      if (!cancelled) {
        setProfileId(data?.id ?? null);
        setLoading(false);
      }
    };

    resolve();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setProfileId(null);
        return;
      }
      // Re-resolve on auth change
      resolve();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  return { profileId, loading };
}
