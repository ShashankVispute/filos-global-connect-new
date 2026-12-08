import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { StoryOverlays } from '@/components/home/storyOverlays';

interface StoryItem { id: string; image: string; mediaType: string; timestamp: Date; viewed: boolean; verification: string; reasons: string[]; eventDropId: string | null; visibility: string; musicTitle?: string | null; musicArtist?: string | null; musicCover?: string | null; musicPreviewUrl?: string | null; musicStartSeconds?: number; musicDurationSeconds?: number; overlays?: StoryOverlays | null }
export interface StoryOptions { capturedInApp?: boolean; eventDropId?: string | null; visibility?: 'everyone' | 'public' | 'private'; position?: { lat: number; lng: number } | null; hash?: string | null; audience?: string[]; musicTitle?: string | null; musicArtist?: string | null; musicCover?: string | null; musicPreviewUrl?: string | null; musicStartSeconds?: number; musicDurationSeconds?: number; overlays?: StoryOverlays | null }
interface UserStory { id: string; user: { username: string; avatar: string }; stories: StoryItem[]; hasViewed: boolean }

interface StoriesContextType {
  userStories: UserStory[];
  myStories: StoryItem[];
  loading: boolean;
  addStory: (file: File, opts?: StoryOptions) => Promise<void>;
  markAsViewed: (userId: string, storyId?: string) => void;
  deleteMyStory: (storyId: string) => Promise<void>;
}

const StoriesContext = createContext<StoriesContextType | null>(null);
export const useStories = () => {
  const ctx = useContext(StoriesContext);
  // Fallback keeps the screen from blanking if the provider is briefly missing (e.g. during a hot reload)
  return ctx ?? FALLBACK;
};

const db = supabase as any;

const FALLBACK: StoriesContextType = {
  userStories: [], myStories: [], loading: true,
  addStory: async () => { throw new Error('Stories are still loading, try again'); },
  markAsViewed: () => {}, deleteMyStory: async () => {},
};

export const StoriesProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [me, setMe] = useState<string | null>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [viewed, setViewed] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const pending = useRef<Set<string>>(new Set());

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setMe(data.session?.user.id ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setMe(s?.user.id ?? null));
    return () => subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    if (!me) { setRows([]); setViewed(new Set()); setLoading(false); return; }
    const { data } = await db.from('stories').select('*').gt('expires_at', new Date().toISOString()).order('created_at');
    const list = data || [];
    const ids = [...new Set(list.map((s: any) => s.profile_id))] as string[];
    const [{ data: profs }, { data: views }] = await Promise.all([
      ids.length ? supabase.from('profiles').select('id, username, avatar_url').in('id', ids) : Promise.resolve({ data: [] as any[] }),
      list.length ? db.from('story_views').select('story_id').eq('viewer_id', me).in('story_id', list.map((s: any) => s.id)) : Promise.resolve({ data: [] }),
    ]);
    setProfiles(Object.fromEntries((profs || []).map((p: any) => [p.id, p])));
    setViewed(new Set((views || []).map((v: any) => v.story_id)));
    setRows(list);
    setLoading(false);
  }, [me]);

  useEffect(() => {
    load();
    if (!me) return;
    const ch = supabase.channel('stories-feed')
      .on('postgres_changes' as any, { event: '*', schema: 'public', table: 'stories' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [me, load]);

  const toItem = (s: any): StoryItem => ({ id: s.id, image: s.media_url, mediaType: s.media_type, timestamp: new Date(s.created_at), viewed: viewed.has(s.id), verification: s.verification_status, reasons: s.verification_reasons || [], eventDropId: s.event_drop_id, visibility: s.visibility, musicTitle: s.music_title || null, musicArtist: s.music_artist || null, musicCover: s.music_cover || null, musicPreviewUrl: s.music_preview_url || null, musicStartSeconds: s.music_start_seconds ?? 0, musicDurationSeconds: s.music_duration_seconds ?? 15, overlays: s.overlays || null });

  const myStories = rows.filter((s) => s.profile_id === me).map(toItem);
  const grouped: Record<string, any[]> = {};
  rows.filter((s) => s.profile_id !== me).forEach((s) => { (grouped[s.profile_id] ||= []).push(s); });
  const userStories: UserStory[] = Object.entries(grouped).map(([pid, list]) => {
    const items = list.map(toItem);
    return {
      id: pid,
      user: { username: profiles[pid]?.username || 'user', avatar: profiles[pid]?.avatar_url || '/placeholder.svg' },
      stories: items,
      hasViewed: items.every((i) => i.viewed),
    };
  }).sort((a, b) => Number(a.hasViewed) - Number(b.hasViewed));

  const markAsViewed = useCallback((userId: string, storyId?: string) => {
    if (!me) return;
    const targets = rows.filter((s) => s.profile_id === userId && (!storyId || s.id === storyId) && !viewed.has(s.id) && !pending.current.has(s.id));
    if (!targets.length) return;
    targets.forEach((t) => pending.current.add(t.id));
    setViewed((prev) => { const n = new Set(prev); targets.forEach((t) => n.add(t.id)); return n; });
    db.from('story_views').upsert(targets.map((t) => ({ story_id: t.id, viewer_id: me })), { onConflict: 'story_id,viewer_id', ignoreDuplicates: true })
      .then(({ error }: any) => { targets.forEach((t) => pending.current.delete(t.id)); if (error) console.error('story view', error); });
  }, [me, rows, viewed]);

  const addStory = async (file: File, opts: StoryOptions = {}) => {
    if (!me) throw new Error('Please sign in');
    if (file.size > 50 * 1024 * 1024) throw new Error('File must be under 50MB');
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `stories/${me}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('media').upload(path, file, { contentType: file.type });
    if (error) throw error;
    const url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
    const { data: row, error: e2 } = await db.from('stories').insert({
      profile_id: me, media_url: url, media_type: file.type.startsWith('video') ? 'video' : 'image',
      captured_in_app: !!opts.capturedInApp, event_drop_id: opts.eventDropId || null,
      visibility: opts.visibility || 'everyone', lat: opts.position?.lat ?? null, lng: opts.position?.lng ?? null,
      media_hash: opts.hash || null,
      music_title: opts.musicTitle || null,
      music_artist: opts.musicArtist || null,
      music_cover: opts.musicCover || null,
      music_preview_url: opts.musicPreviewUrl || null,
      music_start_seconds: opts.musicStartSeconds ?? 0,
      music_duration_seconds: opts.musicDurationSeconds ?? 15,
      overlays: opts.overlays || null,
    }).select('id').single();
    if (e2) throw e2;
    if (opts.audience?.length) {
      const { error: e3 } = await db.from('story_audience').insert(opts.audience.map((pid) => ({ story_id: row.id, profile_id: pid })));
      if (e3) console.error('story audience', e3);
    }
    await load();
  };

  const deleteMyStory = async (storyId: string) => {
    setRows((r) => r.filter((s) => s.id !== storyId));
    const { error } = await db.from('stories').delete().eq('id', storyId);
    if (error) { await load(); throw error; }
  };

  return (
    <StoriesContext.Provider value={{ userStories, myStories, loading, addStory, markAsViewed, deleteMyStory }}>
      {children}
    </StoriesContext.Provider>
  );
};
