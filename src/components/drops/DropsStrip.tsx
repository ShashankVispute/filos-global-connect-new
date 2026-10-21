import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Radio, Users, Clock } from 'lucide-react';
import { Drop, listActiveDrops, timeLeft } from '@/services/dropsApi';
import { supabase } from '@/integrations/supabase/client';

const DropsStrip = () => {
  const nav = useNavigate();
  const [drops, setDrops] = useState<Drop[]>([]);
  const [liveCount, setLiveCount] = useState(0);

  const load = async () => {
    try {
      const data = await listActiveDrops();
      setDrops(data.slice(0, 12));
    } catch { /* ignore */ }
  };

  const loadLive = async () => {
    try {
      const since = new Date(Date.now() - 12 * 3.6e6).toISOString();
      const { count } = await (supabase as any)
        .from('live_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'live')
        .gt('started_at', since);
      setLiveCount(count || 0);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    load();
    loadLive();

    // Subscribe to Realtime for live drops + live sessions
    const ch = supabase.channel('drops-strip-rt')
      .on('postgres_changes' as any, { event: '*', schema: 'public', table: 'drops' }, load)
      .on('postgres_changes' as any, { event: '*', schema: 'public', table: 'live_sessions' }, loadLive)
      .subscribe();

    return () => { supabase.removeChannel(ch); };
  }, []);

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-bold text-sm">Live Drops</h2>
        <div className="flex gap-3">
          <button
            onClick={() => nav('/live')}
            className="text-xs font-semibold flex items-center gap-1 text-destructive"
          >
            <Radio size={12} />
            Live
            {liveCount > 0 && (
              <span className="ml-0.5 min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
                {liveCount}
              </span>
            )}
          </button>
          <button onClick={() => nav('/drops')} className="text-xs text-primary font-semibold">
            See all
          </button>
        </div>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
        {/* Create button */}
        <button
          onClick={() => nav('/drops/new')}
          className="shrink-0 w-24 h-32 rounded-2xl border-2 border-dashed border-primary flex flex-col items-center justify-center gap-1 text-xs font-semibold hover:bg-primary/5 transition-colors"
        >
          <Plus size={20} className="text-primary" />
          Drop it
        </button>

        {drops.length === 0 && (
          <div className="flex items-center text-xs text-muted-foreground px-2">
            No live Drops right now
          </div>
        )}

        {drops.map((d) => {
          const left = timeLeft(d.expires_at);
          const urgent = left.ms > 0 && left.ms < 2 * 3.6e6; // < 2h
          return (
            <button
              key={d.id}
              onClick={() => nav(`/drops/${d.id}`)}
              className="relative shrink-0 w-24 h-32 rounded-2xl overflow-hidden bg-gradient-to-br from-primary/70 to-foreground text-left group"
            >
              {d.cover_url && (
                <img
                  src={d.cover_url}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/20 to-transparent" />

              {/* Category badge */}
              <span className="absolute top-1.5 left-1.5 text-[9px] capitalize bg-foreground/60 text-background rounded-full px-1.5 py-0.5">
                {d.category}
              </span>

              {/* Timer */}
              {left.ms > 0 && (
                <span className={`absolute top-1.5 right-1.5 text-[9px] flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-bold ${urgent ? 'bg-destructive text-destructive-foreground' : 'bg-foreground/50 text-background'}`}>
                  <Clock size={7} />
                  {left.label.slice(0, 5)}
                </span>
              )}

              <p className="absolute bottom-1.5 left-1.5 right-1.5 text-[11px] font-bold text-background line-clamp-2">
                {d.title}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default DropsStrip;
