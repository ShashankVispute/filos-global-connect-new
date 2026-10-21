import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ProfileTheme {
  key: string;
  label: string;
  gradient: string;
  cssGradient: string;
  cardStyle: string;
  accent: string;
  textColor: string;
}

export const PROFILE_THEMES: ProfileTheme[] = [
  { key: 'normal', label: '✦ Normal', gradient: 'from-gray-100 via-white to-gray-50', cssGradient: 'linear-gradient(180deg, #f9f9f9 0%, #ffffff 50%, #f3f3f3 100%)', cardStyle: 'bg-white shadow-sm border border-gray-100', accent: 'bg-gray-900', textColor: 'text-gray-900' },
  { key: 'sunset', label: '🌅 Sunset', gradient: 'from-orange-400 via-pink-500 to-purple-600', cssGradient: 'linear-gradient(135deg, #fb923c, #ec4899, #9333ea)', cardStyle: 'bg-white/15 backdrop-blur-lg', accent: 'bg-orange-400', textColor: 'text-white' },
  { key: 'ocean', label: '🌊 Ocean', gradient: 'from-cyan-400 via-blue-500 to-indigo-600', cssGradient: 'linear-gradient(135deg, #22d3ee, #3b82f6, #4f46e5)', cardStyle: 'bg-white/15 backdrop-blur-lg', accent: 'bg-cyan-400', textColor: 'text-white' },
  { key: 'forest', label: '🌿 Forest', gradient: 'from-emerald-400 via-green-500 to-teal-600', cssGradient: 'linear-gradient(135deg, #34d399, #22c55e, #0d9488)', cardStyle: 'bg-white/15 backdrop-blur-lg', accent: 'bg-emerald-400', textColor: 'text-white' },
  { key: 'neon', label: '⚡ Neon', gradient: 'from-violet-500 via-fuchsia-500 to-pink-500', cssGradient: 'linear-gradient(135deg, #6a00f4, #d946ef, #ff00c8)', cardStyle: 'bg-white/10 backdrop-blur-lg', accent: 'bg-fuchsia-500', textColor: 'text-white' },
  { key: 'pastel', label: '🍬 Pastel', gradient: 'from-pink-200 via-purple-200 to-blue-200', cssGradient: 'linear-gradient(135deg, #fbcfe8, #e9d5ff, #bfdbfe)', cardStyle: 'bg-white/30 backdrop-blur-lg', accent: 'bg-pink-300', textColor: 'text-gray-800' },
  { key: 'midnight', label: '🌙 Midnight', gradient: 'from-gray-900 via-indigo-900 to-purple-900', cssGradient: 'linear-gradient(135deg, #111827, #312e81, #581c87)', cardStyle: 'bg-white/10 backdrop-blur-lg', accent: 'bg-indigo-500', textColor: 'text-white' },
  { key: 'candy', label: '🍭 Candy', gradient: 'from-pink-400 via-yellow-300 to-green-400', cssGradient: 'linear-gradient(135deg, #f472b6, #fde047, #4ade80)', cardStyle: 'bg-white/25 backdrop-blur-lg', accent: 'bg-pink-400', textColor: 'text-gray-800' },
  { key: 'aurora', label: '🌌 Aurora', gradient: 'from-green-300 via-blue-500 to-purple-600', cssGradient: 'linear-gradient(135deg, #86efac, #3b82f6, #9333ea)', cardStyle: 'bg-white/15 backdrop-blur-lg', accent: 'bg-green-400', textColor: 'text-white' },
];

export interface InterestOption {
  key: string;
  label: string;
  emoji: string;
  color: string;
}

export const INTEREST_OPTIONS: InterestOption[] = [
  { key: 'tech', label: 'Tech', emoji: '💻', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { key: 'anime', label: 'Anime', emoji: '🍥', color: 'bg-pink-100 text-pink-700 border-pink-200' },
  { key: 'fitness', label: 'Fitness', emoji: '💪', color: 'bg-green-100 text-green-700 border-green-200' },
  { key: 'music', label: 'Music', emoji: '🎧', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  { key: 'art', label: 'Art', emoji: '🎨', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  { key: 'travel', label: 'Travel', emoji: '✈️', color: 'bg-cyan-100 text-cyan-700 border-cyan-200' },
  { key: 'food', label: 'Food', emoji: '🍕', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  { key: 'gaming', label: 'Gaming', emoji: '🎮', color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  { key: 'fashion', label: 'Fashion', emoji: '👗', color: 'bg-rose-100 text-rose-700 border-rose-200' },
  { key: 'photography', label: 'Photography', emoji: '📸', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { key: 'movies', label: 'Movies', emoji: '🎬', color: 'bg-red-100 text-red-700 border-red-200' },
  { key: 'books', label: 'Books', emoji: '📚', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  { key: 'sports', label: 'Sports', emoji: '⚽', color: 'bg-lime-100 text-lime-700 border-lime-200' },
  { key: 'crypto', label: 'Crypto', emoji: '🪙', color: 'bg-violet-100 text-violet-700 border-violet-200' },
  { key: 'nature', label: 'Nature', emoji: '🌱', color: 'bg-teal-100 text-teal-700 border-teal-200' },
];

export interface TopFriend {
  id: string;
  friend_profile_id: string;
  display_order: number;
  profile?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
    is_online: boolean;
  };
}

export interface ProfileStatus {
  status_emoji: string;
  status_text: string;
  currently_doing: string;
}

export interface ProfileWidget {
  widget_key: string;
  is_enabled: boolean;
  display_order: number;
}

export const useProfileData = (profileId: string | null) => {
  const [theme, setTheme] = useState<string>('sunset');
  const [interests, setInterests] = useState<string[]>([]);
  const [topFriends, setTopFriends] = useState<TopFriend[]>([]);
  const [status, setStatus] = useState<ProfileStatus>({ status_emoji: '😊', status_text: '', currently_doing: '' });
  const [widgets, setWidgets] = useState<ProfileWidget[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!profileId) return;
    setLoading(true);

    const [themeRes, interestsRes, friendsRes, statusRes, widgetsRes] = await Promise.all([
      supabase.from('profile_themes').select('theme_key').eq('profile_id', profileId).maybeSingle(),
      supabase.from('profile_interests').select('interest_key, display_order').eq('profile_id', profileId).order('display_order'),
      supabase.from('top_friends').select('id, friend_profile_id, display_order').eq('profile_id', profileId).order('display_order'),
      supabase.from('profile_status').select('status_emoji, status_text, currently_doing').eq('profile_id', profileId).maybeSingle(),
      supabase.from('profile_widgets').select('widget_key, is_enabled, display_order').eq('profile_id', profileId).order('display_order'),
    ]);

    if (themeRes.data) setTheme(themeRes.data.theme_key);
    if (interestsRes.data) setInterests(interestsRes.data.map(i => i.interest_key));
    if (statusRes.data) setStatus(statusRes.data as ProfileStatus);

    // Initialize default widgets if none exist
    const DEFAULT_WIDGETS: ProfileWidget[] = [
      { widget_key: 'music', is_enabled: true, display_order: 0 },
      { widget_key: 'recent_posts', is_enabled: true, display_order: 1 },
      { widget_key: 'badges', is_enabled: true, display_order: 2 },
    ];

    if (widgetsRes.data && widgetsRes.data.length > 0) {
      setWidgets(widgetsRes.data as ProfileWidget[]);
    } else {
      setWidgets(DEFAULT_WIDGETS);
      // Persist defaults
      await supabase.from('profile_widgets').insert(
        DEFAULT_WIDGETS.map(w => ({ profile_id: profileId, ...w }))
      );
    }

    // Fetch friend profiles
    if (friendsRes.data && friendsRes.data.length > 0) {
      const friendIds = friendsRes.data.map(f => f.friend_profile_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, is_online')
        .in('id', friendIds);

      const enriched = friendsRes.data.map(f => ({
        ...f,
        profile: profiles?.find(p => p.id === f.friend_profile_id),
      }));
      setTopFriends(enriched as TopFriend[]);
    } else {
      setTopFriends([]);
    }

    setLoading(false);
  }, [profileId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Real-time status subscription
  useEffect(() => {
    if (!profileId) return;
    const channel = supabase
      .channel(`profile-status-${profileId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'profile_status',
        filter: `profile_id=eq.${profileId}`,
      }, (payload) => {
        if (payload.new) {
          const n = payload.new as any;
          setStatus({ status_emoji: n.status_emoji, status_text: n.status_text, currently_doing: n.currently_doing });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [profileId]);

  const updateTheme = async (themeKey: string) => {
    if (!profileId) return;
    setTheme(themeKey);
    await supabase.from('profile_themes').upsert({ profile_id: profileId, theme_key: themeKey }, { onConflict: 'profile_id' });
  };

  const updateInterests = async (newInterests: string[]) => {
    if (!profileId) return;
    setInterests(newInterests);
    // Delete all then re-insert
    await supabase.from('profile_interests').delete().eq('profile_id', profileId);
    if (newInterests.length > 0) {
      await supabase.from('profile_interests').insert(
        newInterests.map((key, i) => ({ profile_id: profileId, interest_key: key, display_order: i }))
      );
    }
  };

  const updateStatus = async (newStatus: ProfileStatus) => {
    if (!profileId) return;
    setStatus(newStatus);
    await supabase.from('profile_status').upsert(
      { profile_id: profileId, ...newStatus },
      { onConflict: 'profile_id' }
    );
  };

  const updateWidgets = async (newWidgets: ProfileWidget[]) => {
    if (!profileId) return;
    setWidgets(newWidgets);
    await supabase.from('profile_widgets').delete().eq('profile_id', profileId);
    if (newWidgets.length > 0) {
      await supabase.from('profile_widgets').insert(
        newWidgets.map(w => ({ profile_id: profileId, widget_key: w.widget_key, is_enabled: w.is_enabled, display_order: w.display_order }))
      );
    }
  };

  const toggleWidget = async (widgetKey: string) => {
    const updated = widgets.map(w =>
      w.widget_key === widgetKey ? { ...w, is_enabled: !w.is_enabled } : w
    );
    await updateWidgets(updated);
  };

  return {
    theme, interests, topFriends, status, widgets, loading,
    updateTheme, updateInterests, updateStatus, updateWidgets, toggleWidget,
    refetch: fetchAll,
    getThemeConfig: () => PROFILE_THEMES.find(t => t.key === theme) || PROFILE_THEMES[0],
  };
};
