import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, MapPin, Clock, Search, Bell, Map as MapIcon, LayoutGrid } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { supabase } from '@/integrations/supabase/client';
import DropsMap from '@/components/drops/DropsMap';
import {
  Drop, listActiveDrops, listMemories, getPosition, distanceKm, timeLeft, CHALLENGES,
  listNotifications, markNotificationsRead, listJoinedExpiringSoon, getProfiles, uid,
} from '@/services/dropsApi';
import { formatDistanceToNow } from 'date-fns';

const FILTERS = ['all', 'events', 'food', 'college', 'creators'];

export const DropCard = ({ d, km, onClick }: { d: Drop; km?: number | null; onClick: () => void }) => (
  <button onClick={onClick} className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-gradient-to-br from-primary/70 to-foreground text-left">
    {d.cover_url && <img src={d.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />}
    <div className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-transparent to-transparent" />
    <span className="absolute top-2 left-2 text-[10px] rounded-full bg-foreground/60 text-background px-2 py-0.5 flex items-center gap-1"><Clock size={10} />{timeLeft(d.expires_at).ms > 0 ? timeLeft(d.expires_at).label.slice(0, 5) : 'Memory'}</span>
    {d.challenge && <span className="absolute top-2 right-2 text-[10px] rounded-full bg-primary text-primary-foreground px-2 py-0.5 font-bold">#{d.challenge}</span>}
    <div className="absolute bottom-2 left-2 right-2 text-background">
      <p className="font-bold text-sm leading-tight line-clamp-2">{d.title}</p>
      <p className="text-[10px] opacity-80 flex items-center gap-1 capitalize">{d.location_name && <><MapPin size={10} />{d.location_name}</>}{km != null && ` · ${km.toFixed(1)} km`} · {d.category}</p>
    </div>
  </button>
);

const NOTIF_TEXT: Record<string, string> = { join: 'joined your Drop', contribution: 'added to your Drop', comment: 'reacted in your Drop' };

const Notifications = () => {
  const nav = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [expiring, setExpiring] = useState<Drop[]>([]);
  const [people, setPeople] = useState<Record<string, any>>({});
  const [titles, setTitles] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    const [n, e] = await Promise.all([listNotifications(), listJoinedExpiringSoon()]);
    setItems(n); setExpiring(e);
    setPeople(await getProfiles([...new Set(n.map((x: any) => x.actor_id).filter(Boolean))] as string[]));
    const ids = [...new Set(n.map((x: any) => x.drop_id))];
    if (ids.length) { const { data } = await (supabase as any).from('drops').select('id,title').in('id', ids); setTitles(Object.fromEntries((data || []).map((d: any) => [d.id, d.title]))); }
  }, []);
  useEffect(() => {
    load();
    let ch: any;
    uid().then((me) => { ch = supabase.channel('drop-notifs').on('postgres_changes' as any, { event: 'INSERT', schema: 'public', table: 'drop_notifications', filter: `recipient_id=eq.${me}` }, load).subscribe(); }).catch(() => {});
    return () => { ch && supabase.removeChannel(ch); };
  }, [load]);
  const unread = items.filter((i) => !i.is_read).length + expiring.length;
  return (
    <Popover onOpenChange={(o) => { if (o && items.some((i) => !i.is_read)) markNotificationsRead().then(load); }}>
      <PopoverTrigger asChild>
        <button className="relative p-2" aria-label="Drop notifications"><Bell size={20} />{unread > 0 && <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold">{unread}</span>}</button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 max-h-96 overflow-y-auto">
        {expiring.map((d) => <button key={d.id} onClick={() => nav(`/drops/${d.id}`)} className="w-full text-left p-3 text-sm border-b border-border bg-primary/10">⏳ <b>{d.title}</b> expires in {timeLeft(d.expires_at).label.slice(0, 5)} — save it to Memories</button>)}
        {items.length === 0 && expiring.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No Drop activity yet</p>}
        {items.map((n) => (
          <button key={n.id} onClick={() => nav(`/drops/${n.drop_id}`)} className={`w-full flex gap-2 items-center text-left p-3 text-sm border-b border-border ${n.is_read ? '' : 'bg-muted/60'}`}>
            {people[n.actor_id]?.avatar_url && <img src={people[n.actor_id].avatar_url} className="w-8 h-8 rounded-full" alt="" />}
            <span className="flex-1"><b>@{people[n.actor_id]?.username || 'someone'}</b> {NOTIF_TEXT[n.kind] || 'interacted'} <b>{titles[n.drop_id] || ''}</b><br /><span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</span></span>
          </button>))}
      </PopoverContent>
    </Popover>
  );
};

const DropsDiscover = () => {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [drops, setDrops] = useState<Drop[] | null>(null);
  const [memories, setMemories] = useState<Drop[]>([]);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const challenge = params.get('challenge');
  const [view, setView] = useState<'near' | 'map' | 'memories'>('near');

  useEffect(() => {
    listActiveDrops().then(setDrops).catch(() => setDrops([]));
    listMemories().then(setMemories).catch(() => {});
    getPosition().then(setPos);
  }, []);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (drops || [])
      .filter((d) => filter === 'all' || d.category === filter)
      .filter((d) => !challenge || d.challenge === challenge)
      .filter((d) => !term || [d.title, d.caption, d.location_name, d.challenge, d.category].some((s) => s?.toLowerCase().includes(term.replace(/^#/, ''))))
      .map((d) => ({ d, km: distanceKm(pos, d) }))
      .sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9));
  }, [drops, filter, pos, q, challenge]);
  const open = useCallback((id: string) => nav(`/drops/${id}`), [nav]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border p-4 space-y-3">
        <div className="max-w-md mx-auto flex items-center gap-2">
          <button onClick={() => nav('/')} aria-label="Back"><ArrowLeft size={20} /></button>
          <h1 className="font-black text-xl flex-1">Drops</h1>
          <Notifications />
          <button onClick={() => nav(`/drops/new${challenge ? `?challenge=${challenge}` : ''}`)} className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-sm font-bold"><Plus size={16} />Drop it</button>
        </div>
        <div className="max-w-md mx-auto relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Drops, places, #challenges" maxLength={80} className="w-full h-9 rounded-full bg-muted pl-8 pr-3 text-sm outline-none" />
        </div>
        <div className="max-w-md mx-auto flex gap-4">
          {([['near', 'Near You', LayoutGrid], ['map', 'Map', MapIcon], ['memories', 'Memories', Clock]] as const).map(([v, label, Icon]) =>
            <button key={v} onClick={() => setView(v)} className={`text-sm font-semibold pb-1 border-b-2 flex items-center gap-1 ${view === v ? 'border-primary' : 'border-transparent text-muted-foreground'}`}><Icon size={14} />{label}</button>)}
        </div>
        {view !== 'memories' && <div className="max-w-md mx-auto flex gap-2 overflow-x-auto">
          {FILTERS.map((f) => <button key={f} onClick={() => setFilter(f)} className={`shrink-0 px-3 py-1 rounded-full text-xs capitalize ${filter === f ? 'bg-foreground text-background' : 'bg-muted'}`}>{f}</button>)}
        </div>}
      </div>
      <div className="max-w-md mx-auto p-4 space-y-4">
        {view !== 'memories' && (
          <div>
            <h2 className="font-bold text-sm mb-2">🏆 Drop Challenges</h2>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {CHALLENGES.map((c) => {
                const active = challenge === c.tag; const n = (drops || []).filter((d) => d.challenge === c.tag).length;
                return <button key={c.tag} onClick={() => setParams(active ? {} : { challenge: c.tag })} className={`shrink-0 w-44 text-left rounded-2xl p-3 border ${active ? 'border-primary bg-primary/15' : 'border-border bg-card'}`}>
                  <p className="font-bold text-sm">{c.emoji} {c.title}</p><p className="text-[11px] text-muted-foreground">{c.sub}</p><p className="text-[10px] mt-1 font-semibold">{n} live</p>
                </button>;
              })}
            </div>
          </div>
        )}
        {view === 'map' ? (
          <>
            <DropsMap drops={list.map((x) => x.d)} center={pos} onOpen={open} />
            {!pos && <p className="text-xs text-muted-foreground text-center">Allow location access to centre the map on you.</p>}
            {list.every((x) => x.d.lat == null) && <p className="text-xs text-muted-foreground text-center">No Drops with a pinned location yet.</p>}
          </>
        ) : view === 'near' ? (
          drops === null ? <div className="grid grid-cols-2 gap-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />)}</div>
          : list.length === 0 ? <div className="text-center py-16"><p className="font-bold">{q || challenge ? 'No Drops match that' : 'No live Drops right now'}</p><p className="text-sm text-muted-foreground">Start one and get your people together.</p></div>
          : <div className="grid grid-cols-2 gap-3">{list.map(({ d, km }) => <DropCard key={d.id} d={d} km={km} onClick={() => open(d.id)} />)}</div>
        ) : memories.length === 0 ? <p className="text-center text-sm text-muted-foreground py-16">Save a Drop to keep it here after it expires.</p>
          : <div className="grid grid-cols-2 gap-3">{memories.map((d) => <DropCard key={d.id} d={d} onClick={() => open(d.id)} />)}</div>}
      </div>
    </div>
  );
};

export default DropsDiscover;
