import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Sparkles, Loader2, Bookmark, Share2, Languages, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Drop, getDrop, getDropBundle, getHighlights, generateHighlights, saveMemory, timeLeft } from '@/services/dropsApi';

const LANGS = ['Hindi', 'Marathi', 'Tamil', 'Spanish', 'French'];

const DropHighlights = () => {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const [drop, setDrop] = useState<Drop | null>(null);
  const [contribs, setContribs] = useState<any[]>([]);
  const [h, setH] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState('');

  useEffect(() => {
    (async () => {
      const d = await getDrop(id); setDrop(d);
      if (d) { const [b, hl] = await Promise.all([getDropBundle(id), getHighlights(id)]); setContribs(b.contributions); setH(hl); }
      setLoading(false);
    })();
  }, [id]);

  const run = async (language?: string) => {
    setBusy(true);
    try { setH(await generateHighlights(id, language)); toast.success('Highlights ready ✨'); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const byId = Object.fromEntries(contribs.map((c) => [c.id, c]));
  const stale = h && h.contribution_count < contribs.length;

  if (loading) return <div className="p-4 max-w-md mx-auto space-y-3"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-24" /><Skeleton className="h-48" /></div>;
  if (!drop) return <div className="p-8 text-center">This Drop isn't available.</div>;

  const share = async () => {
    const url = `${window.location.origin}/drops/${id}/highlights`;
    try { navigator.share ? await navigator.share({ title: `${drop.title} highlights`, url }) : await navigator.clipboard.writeText(url); toast.success('Link ready'); } catch { /* cancelled */ }
  };

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="sticky top-0 bg-background/95 backdrop-blur border-b border-border p-4 flex items-center gap-3 max-w-md mx-auto">
        <button onClick={() => nav(-1)} aria-label="Back"><ArrowLeft size={20} /></button>
        <h1 className="font-black flex items-center gap-1.5 flex-1"><Sparkles size={18} className="text-primary" />AI Highlights</h1>
      </div>
      <div className="max-w-md mx-auto p-4 space-y-5">
        <div>
          <h2 className="text-xl font-black">{drop.title}</h2>
          <p className="text-xs text-muted-foreground">{contribs.length} moments · {timeLeft(drop.expires_at).ms > 0 ? `expires in ${timeLeft(drop.expires_at).label}` : 'expired'}</p>
        </div>

        {!h ? (
          <div className="rounded-2xl border border-border p-6 text-center space-y-3">
            <p className="text-sm text-muted-foreground">FILOS AI turns everyone's content into a memory: a summary, best moments with captions, and smart groups.</p>
            <button disabled={busy || !contribs.length} onClick={() => run()} className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground font-bold inline-flex items-center gap-2 disabled:opacity-50">
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{busy ? 'Creating…' : 'Create highlights'}
            </button>
            {!contribs.length && <p className="text-xs text-muted-foreground">Add some content to the Drop first.</p>}
          </div>
        ) : (
          <>
            <div className="rounded-2xl bg-primary/15 p-4 space-y-2">
              <p className="text-sm leading-relaxed">{h.summary}</p>
              {h.translation && <p className="text-sm italic border-t border-border pt-2"><span className="text-xs font-bold not-italic">{h.translation.language}: </span>{h.translation.summary}</p>}
            </div>

            {h.best_moments?.length > 0 && <div>
              <h3 className="font-bold text-sm mb-2">Best moments</h3>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {h.best_moments.map((m: any) => { const c = byId[m.contribution_id]; return (
                  <div key={m.contribution_id} className="shrink-0 w-40">
                    <div className="h-52 rounded-xl overflow-hidden bg-muted flex items-center justify-center">
                      {c?.kind === 'photo' ? <img src={c.media_url} className="w-full h-full object-cover" alt="" /> : c?.kind === 'video' ? <video src={c.media_url} className="w-full h-full object-cover" muted controls playsInline /> : <p className="p-3 text-sm">{c?.text_content || '🎙️'}</p>}
                    </div>
                    <p className="text-xs mt-1 font-semibold">{m.caption}</p>
                  </div>); })}
              </div>
            </div>}

            {h.groups?.length > 0 && <div className="space-y-3">
              <h3 className="font-bold text-sm">Smart groups</h3>
              {h.groups.map((g: any) => (
                <div key={g.label}>
                  <p className="text-xs font-bold text-muted-foreground mb-1">{g.label} · {g.contribution_ids.length}</p>
                  <div className="grid grid-cols-4 gap-1">
                    {g.contribution_ids.map((cid: string) => byId[cid]).filter(Boolean).slice(0, 8).map((c: any) => (
                      <div key={c.id} className="aspect-square rounded-lg overflow-hidden bg-muted text-[10px] flex items-center justify-center">
                        {c.kind === 'photo' ? <img src={c.media_url} className="w-full h-full object-cover" alt="" /> : c.kind === 'video' ? '🎬' : c.kind === 'voice' ? '🎙️' : <span className="p-1 line-clamp-3">{c.text_content}</span>}
                      </div>))}
                  </div>
                </div>))}
            </div>}

            <div className="flex gap-2 items-center">
              <Languages size={16} className="text-muted-foreground" />
              <select value={lang} onChange={(e) => setLang(e.target.value)} className="flex-1 h-9 rounded-lg bg-muted px-2 text-sm">
                <option value="">Translate summary…</option>{LANGS.map((l) => <option key={l}>{l}</option>)}
              </select>
              <button disabled={!lang || busy} onClick={() => run(lang)} className="h-9 px-3 rounded-lg bg-foreground text-background text-sm disabled:opacity-50">Go</button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => saveMemory(id).then(() => toast.success('Saved to Memories')).catch((e) => toast.error(e.message))} className="py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-1"><Bookmark size={14} />Save</button>
              <button onClick={share} className="py-2.5 rounded-xl bg-muted text-sm font-bold flex items-center justify-center gap-1"><Share2 size={14} />Share</button>
              <button disabled={busy} onClick={() => run()} className="py-2.5 rounded-xl bg-muted text-sm font-bold flex items-center justify-center gap-1 disabled:opacity-50">{busy ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}{stale ? 'Update' : 'Redo'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DropHighlights;
