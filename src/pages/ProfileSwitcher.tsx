import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCurrentProfileId } from '@/hooks/useCurrentProfileId';
import Profile from './Profile';
import ClassicProfile from './ClassicProfile';
import ProfileSkeleton from '@/components/skeletons/ProfileSkeleton';

const ProfileSwitcher = () => {
  const { profileId } = useCurrentProfileId();
  const [mode, setMode] = useState<'expressive' | 'classic' | null>(null);

  useEffect(() => {
    if (!profileId) return;
    let active = true;
    supabase
      .from('profiles')
      .select('profile_mode')
      .eq('id', profileId)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        const m = (data as any)?.profile_mode;
        setMode(m === 'classic' ? 'classic' : 'expressive');
      });
    return () => { active = false; };
  }, [profileId]);

  if (!mode) return <ProfileSkeleton />;
  return mode === 'classic' ? <ClassicProfile /> : <Profile />;
};

export default ProfileSwitcher;