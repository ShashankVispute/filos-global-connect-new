import { supabase } from '@/integrations/supabase/client';

export type AccountType = 'user' | 'msme' | 'creator';
export type CollabType = 'sponsored_post' | 'affiliate' | 'product_review' | 'long_term' | 'exclusive';
export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'negotiating' | 'completed' | 'cancelled';

export interface BusinessProfile {
  id: string;
  profile_id: string;
  business_name: string;
  category: string | null;
  website: string | null;
  description: string | null;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  location: string | null;
  social_links: Record<string, string>;
}

export interface CreatorProfile {
  id: string;
  profile_id: string;
  niche: string | null;
  categories: string[];
  social_links: Record<string, string>;
  media_kit_url: string | null;
  audience_demographics: Record<string, unknown>;
  rate_card: Record<string, number>;
  follower_count: number;
  engagement_rate: number;
  location: string | null;
  platforms: string[];
}

export interface Campaign {
  id: string;
  business_profile_id: string;
  title: string;
  description: string | null;
  brief_url: string | null;
  collaboration_type: CollabType;
  budget_min: number | null;
  budget_max: number | null;
  target_niches: string[];
  target_locations: string[];
  follower_min: number;
  follower_max: number | null;
  platforms: string[];
  is_exclusive: boolean;
  status: 'draft' | 'open' | 'closed' | 'completed';
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
}

export interface CollabRequest {
  id: string;
  campaign_id: string | null;
  business_profile_id: string;
  creator_profile_id: string;
  initiated_by: 'brand' | 'creator';
  message: string | null;
  offer_amount: number | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
}

export interface CollabMessage {
  id: string;
  request_id: string;
  sender_profile_id: string;
  content: string;
  attachment_url: string | null;
  created_at: string;
}

const t = (name: string) => supabase.from(name as any) as any;

/* -------- Account / role -------- */

export async function setAccountType(profileId: string, accountType: AccountType) {
  const { error } = await t('profiles').update({ account_type: accountType }).eq('id', profileId);
  if (error) throw error;
}

export async function getMyBusinessProfile(profileId: string): Promise<BusinessProfile | null> {
  const { data } = await t('business_profiles').select('*').eq('profile_id', profileId).maybeSingle();
  return (data as BusinessProfile) ?? null;
}

export async function upsertBusinessProfile(profileId: string, payload: Partial<BusinessProfile>) {
  const existing = await getMyBusinessProfile(profileId);
  if (existing) {
    const { data, error } = await t('business_profiles')
      .update(payload).eq('id', existing.id).select().single();
    if (error) throw error;
    return data as BusinessProfile;
  }
  const { data, error } = await t('business_profiles')
    .insert({ profile_id: profileId, business_name: 'My Business', ...payload })
    .select().single();
  if (error) throw error;
  return data as BusinessProfile;
}

export async function getMyCreatorProfile(profileId: string): Promise<CreatorProfile | null> {
  const { data } = await t('creator_profiles').select('*').eq('profile_id', profileId).maybeSingle();
  return (data as CreatorProfile) ?? null;
}

export async function upsertCreatorProfile(profileId: string, payload: Partial<CreatorProfile>) {
  const existing = await getMyCreatorProfile(profileId);
  if (existing) {
    const { data, error } = await t('creator_profiles')
      .update(payload).eq('id', existing.id).select().single();
    if (error) throw error;
    return data as CreatorProfile;
  }
  const { data, error } = await t('creator_profiles')
    .insert({ profile_id: profileId, ...payload }).select().single();
  if (error) throw error;
  return data as CreatorProfile;
}

/* -------- Campaigns -------- */

export interface CampaignFilters {
  niche?: string;
  collaboration_type?: CollabType;
  budget_min?: number;
  platform?: string;
  location?: string;
  search?: string;
}

export async function listOpenCampaigns(filters: CampaignFilters = {}, limit = 30, offset = 0) {
  let q = t('campaigns')
    .select('*, business_profiles ( business_name, logo_url, category, location )')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.collaboration_type) q = q.eq('collaboration_type', filters.collaboration_type);
  if (filters.niche) q = q.contains('target_niches', [filters.niche]);
  if (filters.platform) q = q.contains('platforms', [filters.platform]);
  if (filters.budget_min) q = q.gte('budget_max', filters.budget_min);
  if (filters.search) q = q.ilike('title', `%${filters.search}%`);

  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as (Campaign & { business_profiles: any })[];
}

export async function listMyCampaigns(businessProfileId: string) {
  const { data, error } = await t('campaigns')
    .select('*').eq('business_profile_id', businessProfileId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Campaign[];
}

export async function createCampaign(payload: Partial<Campaign>) {
  const { data, error } = await t('campaigns').insert(payload).select().single();
  if (error) throw error;
  return data as Campaign;
}

export async function updateCampaign(id: string, patch: Partial<Campaign>) {
  const { data, error } = await t('campaigns').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data as Campaign;
}

/* -------- Creator search -------- */

export interface CreatorFilters {
  niche?: string;
  category?: string;
  follower_min?: number;
  follower_max?: number;
  platform?: string;
  location?: string;
  search?: string;
}

export async function searchCreators(filters: CreatorFilters = {}, limit = 30) {
  let q = t('creator_profiles')
    .select('*, profiles!creator_profiles_profile_id_fkey ( id, username, display_name, avatar_url, bio )')
    .order('follower_count', { ascending: false })
    .limit(limit);

  if (filters.niche) q = q.ilike('niche', `%${filters.niche}%`);
  if (filters.category) q = q.contains('categories', [filters.category]);
  if (filters.platform) q = q.contains('platforms', [filters.platform]);
  if (filters.location) q = q.ilike('location', `%${filters.location}%`);
  if (filters.follower_min) q = q.gte('follower_count', filters.follower_min);
  if (filters.follower_max) q = q.lte('follower_count', filters.follower_max);

  const { data, error } = await q;
  if (error) {
    // Fallback without join if FK alias differs
    const { data: d2 } = await t('creator_profiles').select('*').limit(limit);
    return (d2 ?? []) as any[];
  }
  return (data ?? []) as any[];
}

export async function shortlistCreator(businessProfileId: string, creatorProfileId: string) {
  await t('creator_shortlist').insert({
    business_profile_id: businessProfileId,
    creator_profile_id: creatorProfileId,
  });
}

export async function getShortlist(businessProfileId: string) {
  const { data } = await t('creator_shortlist')
    .select('creator_profile_id, created_at')
    .eq('business_profile_id', businessProfileId);
  return (data ?? []) as any[];
}

/* -------- Collab requests -------- */

export async function createCollabRequest(payload: Partial<CollabRequest>) {
  const { data, error } = await t('collab_requests').insert(payload).select().single();
  if (error) throw error;
  return data as CollabRequest;
}

export async function listBrandRequests(businessProfileId: string) {
  const { data } = await t('collab_requests')
    .select('*, campaigns ( title ), creator_profiles ( id, niche, follower_count, profile_id )')
    .eq('business_profile_id', businessProfileId)
    .order('created_at', { ascending: false });
  return (data ?? []) as any[];
}

export async function listCreatorRequests(creatorProfileId: string) {
  const { data } = await t('collab_requests')
    .select('*, campaigns ( title ), business_profiles ( business_name, logo_url )')
    .eq('creator_profile_id', creatorProfileId)
    .order('created_at', { ascending: false });
  return (data ?? []) as any[];
}

export async function updateRequestStatus(id: string, status: RequestStatus) {
  const { error } = await t('collab_requests').update({ status }).eq('id', id);
  if (error) throw error;
}

/* -------- Messages -------- */

export async function listRequestMessages(requestId: string) {
  const { data } = await t('collab_messages')
    .select('*').eq('request_id', requestId).order('created_at');
  return (data ?? []) as CollabMessage[];
}

export async function sendRequestMessage(requestId: string, senderProfileId: string, content: string, attachment_url?: string) {
  const { data, error } = await t('collab_messages')
    .insert({ request_id: requestId, sender_profile_id: senderProfileId, content, attachment_url })
    .select().single();
  if (error) throw error;
  return data as CollabMessage;
}

export function subscribeRequestMessages(requestId: string, cb: (msg: CollabMessage) => void) {
  const channel = supabase
    .channel(`collab_messages:${requestId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'collab_messages', filter: `request_id=eq.${requestId}` },
      (payload) => cb(payload.new as CollabMessage))
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

/* -------- Ad campaigns -------- */

export async function listMyAds(businessProfileId: string) {
  const { data } = await t('ad_campaigns').select('*')
    .eq('business_profile_id', businessProfileId)
    .order('created_at', { ascending: false });
  return (data ?? []) as any[];
}

export async function createAd(payload: any) {
  const { data, error } = await t('ad_campaigns').insert(payload).select().single();
  if (error) throw error;
  return data;
}