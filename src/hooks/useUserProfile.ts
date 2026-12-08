import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface UserProfile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  age: number | null;
  birthday: string | null;
  gender: string | null;
  relationship_status: string | null;
  is_online: boolean;
  joined_at: string | null;
  currently_watching: string | null;
  currently_watching_cover: string | null;
  currently_listening_title: string | null;
  currently_listening_artist: string | null;
  currently_listening_cover: string | null;
  created_at: string;
  profile_mode?: 'expressive' | 'classic' | null;
  ui_theme?: 'light' | 'dark' | 'system' | null;
  website?: string | null;
  is_private?: boolean;
}

export interface UserPost {
  id: string;
  profile_id: string;
  post_type: 'thought' | 'photo' | 'clip';
  caption: string;
  media_url: string | null;
  thumbnail_url: string | null;
  tags: string[];
  likes_count: number;
  comments_count: number;
  shares_count: number;
  created_at: string;
}

export const useUserProfile = (profileId: string | null) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<UserPost[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    if (!profileId) return;
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', profileId)
      .maybeSingle();
    if (data) setProfile(data as unknown as UserProfile);
  }, [profileId]);

  const fetchPosts = useCallback(async () => {
    if (!profileId) return;
    const { data } = await supabase
      .from('posts')
      .select('*')
      .eq('profile_id', profileId)
      .order('created_at', { ascending: false });
    if (data) setPosts(data as unknown as UserPost[]);
  }, [profileId]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchProfile(), fetchPosts()]);
    setLoading(false);
  }, [fetchProfile, fetchPosts]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const createPost = async (postType: string, caption: string, mediaFile?: File) => {
    if (!profileId) return;

    let media_url: string | null = null;

    if (mediaFile) {
      const ext = mediaFile.name.split('.').pop();
      const path = `${profileId}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('media').upload(path, mediaFile);
      if (error) throw error;
      const { data: urlData } = supabase.storage.from('media').getPublicUrl(path);
      media_url = urlData.publicUrl;
    }

    const { data, error } = await supabase
      .from('posts')
      .insert({
        profile_id: profileId,
        post_type: postType,
        caption,
        media_url,
      })
      .select()
      .single();

    if (error) throw error;
    if (data) setPosts(prev => [data as unknown as UserPost, ...prev]);
    return data;
  };

  const deletePost = async (postId: string) => {
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (error) throw error;
    setPosts(prev => prev.filter(p => p.id !== postId));
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!profileId) return;
    const { error } = await supabase
      .from('profiles')
      .update(updates as any)
      .eq('id', profileId);
    if (error) throw error;
    setProfile(prev => prev ? { ...prev, ...updates } : null);
  };

  return {
    profile, posts, loading,
    createPost, deletePost, updateProfile,
    refetch: fetchAll,
    photos: posts.filter(p => p.post_type === 'photo'),
    clips: posts.filter(p => p.post_type === 'clip'),
    thoughts: posts.filter(p => p.post_type === 'thought'),
  };
};
