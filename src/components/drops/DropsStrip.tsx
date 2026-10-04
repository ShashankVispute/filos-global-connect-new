import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Radio } from 'lucide-react';
import { Drop, listActiveDrops } from '@/services/dropsApi';

const DropsStrip = () => {
  const nav = useNavigate();
  const [drops, setDrops] = useState<Drop[]>([]);
  useEffect(() => { listActiveDrops().then((d) => setDrops(d.slice(0, 12))).catch(() => {}); }, []);
  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-bold text-sm">Live Drops</h2>
        <div className="flex gap-3">
          <button onClick={() => nav('/live')} className="text-xs font-semibold flex items-center gap-1 text-destructive"><Radio size={12} />Live</button>
          <button onClick={() => nav('/drops')} className="text-xs text-primary font-semibold">See all</button>
        </div>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
        <button onClick={() => nav('/drops/new')} className="shrink-0 w-24 h-32 rounded-2xl border-2 border-dashed border-primary flex flex-col items-center justify-center gap-1 text-xs font-semibold">
          <Plus size={20} className="text-primary" />Drop it
        </button>
        {drops.map((d) => (
          <button key={d.id} onClick={() => nav(`/drops/${d.id}`)} className="relative shrink-0 w-24 h-32 rounded-2xl overflow-hidden bg-gradient-to-br from-primary/70 to-foreground text-left">
            {d.cover_url && <img src={d.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/90 to-transparent" />
            <p className="absolute bottom-1.5 left-1.5 right-1.5 text-[11px] font-bold text-background line-clamp-2">{d.title}</p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default DropsStrip;
