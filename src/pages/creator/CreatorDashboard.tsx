import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Sparkles, TrendingUp, MessageSquare, Megaphone } from 'lucide-react';
import { useCurrentProfileId } from '@/hooks/useCurrentProfileId';
import { getMyCreatorProfile, upsertCreatorProfile, listCreatorRequests, listOpenCampaigns, updateRequestStatus, type CreatorProfile } from '@/services/collabApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const CreatorDashboard = () => {
  const { profileId } = useCurrentProfileId();
  const navigate = useNavigate();
  const [creator, setCreator] = useState<CreatorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [niche, setNiche] = useState('');
  const [creating, setCreating] = useState(false);
  const [requests, setRequests] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);

  useEffect(() => {
    if (!profileId) return;
    (async () => {
      const c = await getMyCreatorProfile(profileId);
      setCreator(c);
      setLoading(false);
      if (c) refresh(c.id);
    })();
  }, [profileId]);

  const refresh = async (creatorId: string) => {
    const [r, d] = await Promise.all([listCreatorRequests(creatorId), listOpenCampaigns({}, 30)]);
    setRequests(r); setDeals(d);
  };

  const becomeCreator = async () => {
    if (!profileId) return;
    setCreating(true);
    try {
      await supabase.from('profiles').update({ account_type: 'creator' } as any).eq('id', profileId);
      const c = await upsertCreatorProfile(profileId, { niche: niche.trim() || null });
      setCreator(c); refresh(c.id);
      toast.success('Creator workspace ready');
    } catch (e: any) { toast.error(e.message || 'Failed'); }
    finally { setCreating(false); }
  };

  const respond = async (id: string, status: 'accepted' | 'rejected') => {
    await updateRequestStatus(id, status);
    if (creator) refresh(creator.id);
    toast.success(`Request ${status}`);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;

  if (!creator) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full space-y-6 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center">
            <Sparkles size={32} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Become a Creator</h1>
            <p className="text-sm text-muted-foreground mt-1">Get discovered by brands and monetize your content.</p>
          </div>
          <Input placeholder="Your niche (e.g. fashion)" value={niche} onChange={e => setNiche(e.target.value)} className="h-12" />
          <Button onClick={becomeCreator} disabled={creating} className="w-full h-12">
            {creating ? <Loader2 className="animate-spin" size={18} /> : 'Activate Creator Mode'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="border-b border-border bg-background/85 backdrop-blur sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="font-semibold">Creator Hub</h1>
          <Badge variant="outline" className="gap-1"><Sparkles size={12} /> {creator.niche || 'Mixed'}</Badge>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 pt-6">
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Stat icon={<TrendingUp size={18} />} label="Followers" value={creator.follower_count} />
          <Stat icon={<MessageSquare size={18} />} label="Requests" value={requests.length} />
          <Stat icon={<Megaphone size={18} />} label="Open Deals" value={deals.length} />
        </div>
        <Tabs defaultValue="discover">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="discover">Discover Deals</TabsTrigger>
            <TabsTrigger value="requests">My Requests</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="discover" className="mt-4 space-y-3">
            {!deals.length && <p className="text-center text-sm text-muted-foreground py-12">No deals yet</p>}
            {deals.map((d: any) => (
              <button key={d.id} onClick={() => navigate(`/deals/${d.id}`)}
                className="w-full text-left p-4 rounded-xl border border-border hover:bg-muted/40 transition">
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{d.title}</p>
                    <p className="text-xs text-muted-foreground">{d.business_profiles?.business_name || 'Brand'} • {d.collaboration_type.replace('_',' ')}</p>
                  </div>
                  {d.budget_max ? <span className="text-sm font-medium shrink-0">₹{d.budget_min || 0}–{d.budget_max}</span> : null}
                </div>
                {d.is_exclusive && <Badge variant="outline" className="mt-2 text-xs">Exclusive</Badge>}
              </button>
            ))}
          </TabsContent>

          <TabsContent value="requests" className="mt-4 space-y-3">
            {!requests.length && <p className="text-center text-sm text-muted-foreground py-12">No requests yet</p>}
            {requests.map((r: any) => (
              <div key={r.id} className="p-4 rounded-xl border border-border">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <p className="font-medium">{r.business_profiles?.business_name || 'Brand'}</p>
                    <p className="text-xs text-muted-foreground">{r.campaigns?.title || 'Direct invite'}</p>
                    {r.offer_amount && <p className="text-sm mt-1">Offer: ₹{r.offer_amount}</p>}
                  </div>
                  <Badge>{r.status}</Badge>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" onClick={() => navigate(`/collabs/${r.id}`)}>Open chat</Button>
                  {r.status === 'pending' && (
                    <>
                      <Button size="sm" onClick={() => respond(r.id, 'accepted')}>Accept</Button>
                      <Button size="sm" variant="destructive" onClick={() => respond(r.id, 'rejected')}>Reject</Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="analytics" className="mt-4">
            <p className="text-sm text-muted-foreground py-12 text-center">Analytics dashboard coming soon — your engagement, audience insights, and earnings will appear here.</p>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

const Stat = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) => (
  <div className="p-4 rounded-xl border border-border bg-card">
    <div className="flex items-center gap-2 text-muted-foreground text-xs">{icon}<span>{label}</span></div>
    <div className="text-2xl font-bold mt-1">{value.toLocaleString()}</div>
  </div>
);

export default CreatorDashboard;