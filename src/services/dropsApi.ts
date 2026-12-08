import { supabase } from '@/integrations/supabase/client';
import type { StoryOverlays } from '@/components/home/storyOverlays';

export type Visibility = 'friends' | 'circle' | 'nearby' | 'public';
export type Contribute = 'only_me' | 'invited' | 'friends' | 'anyone';

export interface Poll { question: string; options: string[] }
export interface EventInfo { name?: string; date?: string; venue?: string }
export interface Sticker { text: string; x: number; y: number }

export interface Drop {
  id: string; profile_id: string; title: string; caption: string | null;
  category: string; visibility: string; contribute: string; cover_url: string | null;
  location_name: string | null; lat: number | null; lng: number | null;
  music_title: string | null; music_artist: string | null;
  music_cover?: string | null; music_preview_url?: string | null;
  music_start_seconds?: number | null; music_duration_seconds?: number | null;
  overlays?: StoryOverlays | null;
  stickers: Sticker[]; poll: Poll | null; event_info: EventInfo | null; challenge?: string | null;
  created_at: string; expires_at: string;
}

export const DROP_CATEGORIES = ['events', 'food', 'college', 'creators', 'trip', 'study', 'sports', 'meetup'];

const db = supabase as any;

export async function uid() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Please sign in');
  return id;
}

export async function uploadDropMedia(file: Blob, ext: string) {
  const me = await uid();
  const path = `drops/${me}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { error } = await supabase.storage.from('media').upload(path, file, { contentType: file.type || undefined });
  if (error) throw error;
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
}

export function kindFromFile(f: File): 'photo' | 'video' | 'voice' {
  if (f.type.startsWith('video')) return 'video';
  if (f.type.startsWith('audio')) return 'voice';
  return 'photo';
}

export async function createDrop(input: Partial<Drop> & { title: string }, first?: { kind: string; media_url?: string; text_content?: string }) {
  const me = await uid();
  const expiresAt = input.expires_at ?? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await db.from('drops').insert({ ...input, expires_at: expiresAt, profile_id: me }).select().single();
  if (error) throw error;
  await db.from('drop_members').insert({ drop_id: data.id, profile_id: me });
  if (first) await addContribution(data.id, first);
  return data as Drop;
}

export async function deleteDrop(id: string) {
  await db.from('drops').delete().eq('id', id);
}

export async function purgeMyExpiredDrops() {
  try {
    const { data } = await supabase.auth.getSession();
    const me = data.session?.user.id;
    if (!me) return;
    await db
      .from('drops')
      .delete()
      .eq('profile_id', me)
      .lte('expires_at', new Date().toISOString());
  } catch {
    // Non-blocking cleanup
  }
}

export async function addContribution(dropId: string, c: { kind: string; media_url?: string; text_content?: string }) {
  const me = await uid();
  const { error } = await db.from('drop_contributions').insert({ drop_id: dropId, profile_id: me, ...c });
  if (error) throw error;
}

export async function listActiveDrops() {
  purgeMyExpiredDrops();
  const { data, error } = await db.from('drops').select('*').gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false }).limit(60);
  if (error) throw error;
  return (data || []) as Drop[];
}

export async function getDrop(id: string) {
  const { data, error } = await db.from('drops').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  if (new Date(data.expires_at).getTime() <= Date.now()) {
    // Auto-delete expired drop if owned by current user
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user.id === data.profile_id) {
      await db.from('drops').delete().eq('id', id);
    }
    return null;
  }
  return data as Drop;
}

export async function getDropBundle(id: string) {
  const [c, m, r, cm, v] = await Promise.all([
    db.from('drop_contributions').select('*').eq('drop_id', id).order('created_at'),
    db.from('drop_members').select('profile_id').eq('drop_id', id),
    db.from('drop_reactions').select('*').eq('drop_id', id),
    db.from('drop_comments').select('*').eq('drop_id', id).order('created_at'),
    db.from('drop_poll_votes').select('*').eq('drop_id', id),
  ]);
  return { contributions: c.data || [], members: m.data || [], reactions: r.data || [], comments: cm.data || [], votes: v.data || [] };
}

export async function getProfiles(ids: string[]) {
  if (!ids.length) return {} as Record<string, any>;
  const { data } = await supabase.from('profiles').select('id, username, display_name, avatar_url').in('id', ids);
  return Object.fromEntries((data || []).map((p) => [p.id, p]));
}

export async function joinDrop(id: string) { const me = await uid(); const { error } = await db.from('drop_members').insert({ drop_id: id, profile_id: me }); if (error && error.code !== '23505') throw error; }
export async function leaveDrop(id: string) { const me = await uid(); await db.from('drop_members').delete().eq('drop_id', id).eq('profile_id', me); }
export async function react(id: string, emoji: string, contributionId?: string) {
  const me = await uid();
  const cid = contributionId ?? null;
  // Check if user already reacted with same emoji on this contribution
  let q = db.from('drop_reactions').select('id').eq('drop_id', id).eq('profile_id', me).eq('emoji', emoji);
  q = cid === null ? q.is('contribution_id', null) : q.eq('contribution_id', cid);
  const { data: existing } = await q.maybeSingle();
  if (existing) {
    // Toggle off
    await db.from('drop_reactions').delete().eq('id', existing.id);
  } else {
    const { error } = await db.from('drop_reactions').insert({ drop_id: id, profile_id: me, emoji, contribution_id: cid });
    if (error && error.code !== '23505') throw error;
  }
}
export async function comment(id: string, content: string) { const me = await uid(); const { error } = await db.from('drop_comments').insert({ drop_id: id, profile_id: me, content: content.slice(0, 500) }); if (error) throw error; }
export async function vote(id: string, option_index: number) { const me = await uid(); const { error } = await db.from('drop_poll_votes').upsert({ drop_id: id, profile_id: me, option_index }, { onConflict: 'drop_id,profile_id' }); if (error) throw error; }
export async function saveMemory(id: string) { const me = await uid(); const { error } = await db.from('drop_memories').insert({ drop_id: id, profile_id: me }); if (error && error.code !== '23505') throw error; }

export async function listMemories() {
  const me = await uid();
  const { data } = await db.from('drop_memories').select('drop_id').eq('profile_id', me);
  const ids = (data || []).map((d: any) => d.drop_id);
  if (!ids.length) return [] as Drop[];
  const { data: drops } = await db.from('drops').select('*').in('id', ids);
  return (drops || []) as Drop[];
}

export function distanceKm(a?: { lat: number; lng: number } | null, b?: { lat: number | null; lng: number | null }) {
  if (!a || b?.lat == null || b?.lng == null) return null;
  const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function getPosition(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res(null), { timeout: 8000 });
  });
}

export function timeLeft(expires: string) {
  const ms = Math.max(0, new Date(expires).getTime() - Date.now());
  const h = Math.floor(ms / 3.6e6), m = Math.floor((ms % 3.6e6) / 6e4), s = Math.floor((ms % 6e4) / 1000);
  return { ms, label: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` };
}

export const CHALLENGES = [
  { tag: 'MyCityDrop', title: '#MyCityDrop', sub: 'Show your city in 60 seconds', emoji: '🏙️' },
  { tag: 'CollegeVibes', title: '#CollegeVibes', sub: 'Capture your college life', emoji: '🎓' },
  { tag: 'FoodDrop', title: '#FoodDrop', sub: 'Share your favourite food spots', emoji: '🍜' },
];

export async function getHighlights(id: string) {
  const { data } = await db.from('drop_highlights').select('*').eq('drop_id', id).maybeSingle();
  return data;
}
export async function generateHighlights(dropId: string, language?: string | null) {
  const { data, error } = await supabase.functions.invoke('drop-highlights', { body: { dropId, language: language || null } });
  if (error) {
    let msg = 'Could not create highlights';
    try { msg = (await (error as any).context.json()).error || msg; } catch { /* ignore */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function listNotifications() {
  const me = await uid();
  const { data } = await db.from('drop_notifications').select('*').eq('recipient_id', me).order('created_at', { ascending: false }).limit(50);
  return data || [];
}
export async function markNotificationsRead() {
  const me = await uid();
  await db.from('drop_notifications').update({ is_read: true }).eq('recipient_id', me).eq('is_read', false);
}
export async function listJoinedExpiringSoon() {
  const me = await uid();
  const { data } = await db.from('drop_members').select('drop_id').eq('profile_id', me);
  const ids = (data || []).map((d: any) => d.drop_id);
  if (!ids.length) return [] as Drop[];
  const soon = new Date(Date.now() + 2 * 3.6e6).toISOString();
  const { data: drops } = await db.from('drops').select('*').in('id', ids).gt('expires_at', new Date().toISOString()).lt('expires_at', soon);
  return (drops || []) as Drop[];
}
