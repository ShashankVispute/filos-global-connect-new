import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Radio } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { getProfiles } from '@/services/dropsApi';
import VerifiedBadge from '@/components/common/VerifiedBadge';

const LiveList = () => {
  const nav = useNavigate();
  const [lives, setLives] = useState<any[] | null>(null);
  const [profiles, setProfiles] = useState<Record<string, any>>({});

  useEffect(() => {
    const load = async () => {
      // Sessions older than 12h without an end are treated as abandoned
      const since = new Date(Date.now() - 12 * 3.6e6).toISOString();
      const { data } = await (supabase as any).from('live_sessions').select('*').eq('status', 'live').gt('started_at', since).order('started_at', { ascending: false });
      setLives(data || []);
      setProfiles(await getProfiles([...new Set((data || []).map((l: any) => l.host_id))] as string[]));
    };
    load();
    const ch = supabase.channel('live-list').on('postgres_changes' as any, { event: '*', schema: 'public', table: 'live_sessions' }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 bg-background/95 backdrop-blur border-b border-border p-4">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button onClick={() => nav('/')} aria-label="Back"><ArrowLeft size={20} /></button>
          <h1 className="font-black text-xl flex-1">Live</h1>
          <button onClick={() => nav('/live/new')} className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-destructive text-destructive-foreground text-sm font-bold"><Radio size={16} />Go Live</button>
        </div>
      </div>
      <div className="max-w-md mx-auto p-4 space-y-3">
        {lives === null ? [...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)
          : lives.length === 0 ? <div className="text-center py-16"><p className="font-bold">Nobody is live right now</p><p className="text-sm text-muted-foreground">Start a live and your friends can join.</p></div>
          : lives.map((l) => { const p = profiles[l.host_id]; return (
            <button key={l.id} onClick={() => nav(`/live/${l.id}`)} className="w-full flex items-center gap-3 p-3 rounded-2xl border border-border bg-card text-left">
              <div className="relative"><img src={p?.avatar_url || '/placeholder.svg'} className="w-14 h-14 rounded-full border-2 border-destructive" alt="" />
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 rounded bg-destructive text-destructive-foreground text-[9px] font-bold">LIVE</span></div>
              <div className="flex-1 min-w-0"><p className="font-bold truncate flex items-center gap-1">{l.title} <VerifiedBadge status={l.verification_status} compact /></p><p className="text-xs text-muted-foreground">@{p?.username || 'user'} · started {formatDistanceToNow(new Date(l.started_at), { addSuffix: true })}</p></div>
            </button>); })}
      </div>
    </div>
  );
};

export default LiveList;
