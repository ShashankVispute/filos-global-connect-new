import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, MapPin, Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Drop, listActiveDrops, listMemories, getPosition, distanceKm, timeLeft } from '@/services/dropsApi';

const FILTERS = ['all', 'events', 'food', 'college', 'creators'];

export const DropCard = ({ d, km, onClick }: { d: Drop; km?: number | null; onClick: () => void }) => (
  <button onClick={onClick} className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-gradient-to-br from-primary/70 to-foreground text-left">
    {d.cover_url && <img src={d.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />}
    <div className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-transparent to-transparent" />
    <span className="absolute top-2 left-2 text-[10px] rounded-full bg-foreground/60 text-background px-2 py-0.5 flex items-center gap-1"><Clock size={10} />{timeLeft(d.expires_at).ms > 0 ? timeLeft(d.expires_at).label.slice(0, 5) : 'Memory'}</span>
    <div className="absolute bottom-2 left-2 right-2 text-background">
      <p className="font-bold text-sm leading-tight line-clamp-2">{d.title}</p>
      <p className="text-[10px] opacity-80 flex items-center gap-1 capitalize">{d.location_name && <><MapPin size={10} />{d.location_name}</>}{km != null && ` · ${km.toFixed(1)} km`} · {d.category}</p>
    </div>
  </button>
);

const DropsDiscover = () => {
  const nav = useNavigate();
  const [drops, setDrops] = useState<Drop[] | null>(null);
  const [memories, setMemories] = useState<Drop[]>([]);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState<'near' | 'memories'>('near');

  useEffect(() => {
    listActiveDrops().then(setDrops).catch(() => setDrops([]));
    listMemories().then(setMemories).catch(() => {});
    getPosition().then(setPos);
  }, []);

  const list = useMemo(() => {
    const src = (drops || []).filter((d) => filter === 'all' || d.category === filter);
    return src.map((d) => ({ d, km: distanceKm(pos, d) }))
      .sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9));
  }, [drops, filter, pos]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border p-4">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button onClick={() => nav('/')} aria-label="Back"><ArrowLeft size={20} /></button>
          <h1 className="font-black text-xl flex-1">Drops</h1>
          <button onClick={() => nav('/drops/new')} className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-sm font-bold"><Plus size={16} />Drop it</button>
        </div>
        <div className="max-w-md mx-auto flex gap-2 mt-3">
          {(['near', 'memories'] as const).map((v) => <button key={v} onClick={() => setView(v)} className={`text-sm font-semibold pb-1 border-b-2 ${view === v ? 'border-primary' : 'border-transparent text-muted-foreground'}`}>{v === 'near' ? 'Near You' : 'Memories'}</button>)}
        </div>
        {view === 'near' && <div className="max-w-md mx-auto flex gap-2 mt-3 overflow-x-auto">
          {FILTERS.map((f) => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1 rounded-full text-xs capitalize ${filter === f ? 'bg-foreground text-background' : 'bg-muted'}`}>{f}</button>)}
        </div>}
      </div>
      <div className="max-w-md mx-auto p-4">
        {view === 'near' ? (
          drops === null ? <div className="grid grid-cols-2 gap-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />)}</div>
          : list.length === 0 ? <div className="text-center py-16"><p className="font-bold">No live Drops right now</p><p className="text-sm text-muted-foreground">Start one and get your people together.</p></div>
          : <div className="grid grid-cols-2 gap-3">{list.map(({ d, km }) => <DropCard key={d.id} d={d} km={km} onClick={() => nav(`/drops/${d.id}`)} />)}</div>
        ) : memories.length === 0 ? <p className="text-center text-sm text-muted-foreground py-16">Save a Drop to keep it here after it expires.</p>
          : <div className="grid grid-cols-2 gap-3">{memories.map((d) => <DropCard key={d.id} d={d} onClick={() => nav(`/drops/${d.id}`)} />)}</div>}
      </div>
    </div>
  );
};

export default DropsDiscover;
