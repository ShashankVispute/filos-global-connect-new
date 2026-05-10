import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Plus, Users, Megaphone, MessageSquare, Star, Loader2, Building2 } from 'lucide-react';
import { useCurrentProfileId } from '@/hooks/useCurrentProfileId';
import {
  getMyBusinessProfile, upsertBusinessProfile, listMyCampaigns,
  listBrandRequests, searchCreators, shortlistCreator, listMyAds,
  type BusinessProfile, type Campaign,
} from '@/services/collabApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import CampaignFormModal from '@/components/business/CampaignFormModal';
import InviteCreatorModal from '@/components/business/InviteCreatorModal';
import { supabase } from '@/integrations/supabase/client';

const BrandDashboard = () => {
  const { profileId } = useCurrentProfileId();
  const navigate = useNavigate();
  const [biz, setBiz] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [bizName, setBizName] = useState('');

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [creators, setCreators] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [campaignModal, setCampaignModal] = useState(false);
  const [inviteCreator, setInviteCreator] = useState<any | null>(null);

  useEffect(() => {
    if (!profileId) return;
    (async () => {
      const b = await getMyBusinessProfile(profileId);
      setBiz(b);
      setLoading(false);
      if (b) refresh(b.id);
    })();
  }, [profileId]);

  const refresh = async (bizId: string) => {
    const [c, r, cr, a] = await Promise.all([
      listMyCampaigns(bizId), listBrandRequests(bizId),
      searchCreators({}, 24), listMyAds(bizId),
    ]);
    setCampaigns(c); setRequests(r); setCreators(cr); setAds(a);
  };

  const handleSearch = async () => {
    setCreators(await searchCreators({ search }, 24));
  };

  const createBusiness = async () => {
    if (!profileId || !bizName.trim()) return;
    setCreating(true);
    try {
      await supabase.from('profiles').update({ account_type: 'msme' } as any).eq('id', profileId);
      const b = await upsertBusinessProfile(profileId, { business_name: bizName.trim() });
      setBiz(b);
      refresh(b.id);
      toast.success('Welcome aboard! Your brand workspace is ready.');
    } catch (e: any) {
      toast.error(e.message || 'Could not create business');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;
  }

  if (!biz) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full space-y-6 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center">
            <Building2 size={32} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Become a Brand</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Post collab opportunities, run ads, and discover creators.
            </p>
          </div>
          <Input
            placeholder="Your business name"
            value={bizName}
            onChange={(e) => setBizName(e.target.value)}
            className="h-12"
          />
          <Button onClick={createBusiness} disabled={creating || !bizName.trim()} className="w-full h-12">
            {creating ? <Loader2 className="animate-spin" size={18} /> : 'Create Brand Workspace'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="border-b border-border bg-background/85 backdrop-blur sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {biz.logo_url ? (
              <img src={biz.logo_url} className="w-10 h-10 rounded-lg object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                {biz.business_name[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-semibold leading-tight">{biz.business_name}</h1>
              <p className="text-xs text-muted-foreground">Brand Dashboard</p>
            </div>
          </div>
          <Button size="sm" onClick={() => setCampaignModal(true)} className="gap-2">
            <Plus size={16} /> New Campaign
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <Stat icon={<Megaphone size={18} />} label="Campaigns" value={campaigns.length} />
          <Stat icon={<MessageSquare size={18} />} label="Requests" value={requests.length} />
          <Stat icon={<Briefcase size={18} />} label="Active Ads" value={ads.filter(a => a.status === 'live').length} />
          <Stat icon={<Star size={18} />} label="Shortlist" value={0} />
        </div>

        <Tabs defaultValue="campaigns">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
            <TabsTrigger value="requests">Requests</TabsTrigger>
            <TabsTrigger value="creators">Find Creators</TabsTrigger>
            <TabsTrigger value="ads">Ads</TabsTrigger>
          </TabsList>

          <TabsContent value="campaigns" className="mt-4 space-y-3">
            {campaigns.length === 0 && (
              <Empty icon={<Megaphone />} title="No campaigns yet" hint="Post your first collab opportunity" />
            )}
            {campaigns.map(c => (
              <div key={c.id} className="p-4 rounded-xl border border-border hover:bg-muted/40 transition">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{c.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{c.collaboration_type.replace('_', ' ')}</p>
                  </div>
                  <Badge variant={c.status === 'open' ? 'default' : 'secondary'}>{c.status}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{c.description}</p>
                <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                  {c.budget_max ? <span>₹{c.budget_min || 0} – ₹{c.budget_max}</span> : null}
                  {c.is_exclusive && <Badge variant="outline" className="text-xs">Exclusive</Badge>}
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="requests" className="mt-4 space-y-3">
            {requests.length === 0 && <Empty icon={<MessageSquare />} title="No requests yet" hint="Invite creators to collaborate" />}
            {requests.map(r => (
              <button
                key={r.id}
                onClick={() => navigate(`/collabs/${r.id}`)}
                className="w-full text-left p-4 rounded-xl border border-border hover:bg-muted/40 transition"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{r.campaigns?.title || 'Direct invite'}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.creator_profiles?.niche || 'Creator'} • {r.creator_profiles?.follower_count?.toLocaleString() || 0} followers
                    </p>
                  </div>
                  <Badge variant={statusVariant(r.status)}>{r.status}</Badge>
                </div>
              </button>
            ))}
          </TabsContent>

          <TabsContent value="creators" className="mt-4 space-y-3">
            <div className="flex gap-2">
              <Input placeholder="Search by niche, location…" value={search} onChange={e => setSearch(e.target.value)} />
              <Button onClick={handleSearch}>Search</Button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 mt-3">
              {creators.map((c: any) => {
                const p = c.profiles || {};
                return (
                  <div key={c.id} className="p-4 rounded-xl border border-border flex items-start gap-3">
                    <img src={p.avatar_url || 'https://via.placeholder.com/48'} className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{p.display_name || 'Creator'}</p>
                      <p className="text-xs text-muted-foreground truncate">@{p.username || ''}</p>
                      <p className="text-xs mt-1">
                        {c.niche || 'Mixed'} • {c.follower_count?.toLocaleString() || 0} followers
                      </p>
                      <div className="flex gap-2 mt-2">
                        <Button size="sm" variant="outline" className="h-7 text-xs"
                          onClick={() => shortlistCreator(biz.id, c.id).then(() => toast.success('Shortlisted')).catch(() => toast.error('Already in shortlist'))}>
                          <Star size={12} className="mr-1" /> Shortlist
                        </Button>
                        <Button size="sm" className="h-7 text-xs" onClick={() => setInviteCreator(c)}>
                          Invite
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {!creators.length && <Empty icon={<Users />} title="No creators found" hint="Try a different search" />}
            </div>
          </TabsContent>

          <TabsContent value="ads" className="mt-4 space-y-3">
            {ads.length === 0 && <Empty icon={<Megaphone />} title="No ads running" hint="Ad campaign creation coming soon" />}
            {ads.map((a: any) => (
              <div key={a.id} className="p-4 rounded-xl border border-border">
                <div className="flex justify-between">
                  <h3 className="font-semibold">{a.title}</h3>
                  <Badge>{a.status}</Badge>
                </div>
                <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                  <span>{a.impressions.toLocaleString()} impressions</span>
                  <span>{a.clicks.toLocaleString()} clicks</span>
                </div>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </main>

      <CampaignFormModal
        open={campaignModal}
        onOpenChange={setCampaignModal}
        businessProfileId={biz.id}
        onCreated={() => refresh(biz.id)}
      />
      {inviteCreator && (
        <InviteCreatorModal
          open={!!inviteCreator}
          onOpenChange={(o) => !o && setInviteCreator(null)}
          businessProfileId={biz.id}
          creator={inviteCreator}
          campaigns={campaigns.filter(c => c.status === 'open')}
          onSent={() => { setInviteCreator(null); refresh(biz.id); }}
        />
      )}
    </div>
  );
};

const Stat = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) => (
  <div className="p-4 rounded-xl border border-border bg-card">
    <div className="flex items-center gap-2 text-muted-foreground text-xs">{icon}<span>{label}</span></div>
    <div className="text-2xl font-bold mt-1">{value}</div>
  </div>
);

const Empty = ({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) => (
  <div className="py-12 text-center text-muted-foreground">
    <div className="w-12 h-12 mx-auto rounded-full bg-muted flex items-center justify-center mb-3">{icon}</div>
    <p className="font-medium">{title}</p>
    <p className="text-xs mt-1">{hint}</p>
  </div>
);

const statusVariant = (s: string): any => {
  if (s === 'accepted' || s === 'completed') return 'default';
  if (s === 'rejected' || s === 'cancelled') return 'destructive';
  return 'secondary';
};

export default BrandDashboard;