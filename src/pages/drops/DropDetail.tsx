import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Sparkles, ArrowLeft, MapPin, Music, Plus, Heart, MessageCircle, Share2, Bookmark, X, Loader2, Clock, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import EventStories from '@/components/drops/EventStories';
import {
  Drop, getDrop, getDropBundle, getProfiles, joinDrop, leaveDrop, react, comment, vote, saveMemory,
  addContribution, uploadDropMedia, kindFromFile, timeLeft, uid,
} from '@/services/dropsApi';

const TABS = ['all', 'photo', 'video', 'text', 'voice'] as const;
const EMOJIS = ['🔥', '❤️', '😍', '😂'];

const DropDetail = () => {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const [drop, setDrop] = useState<Drop | null>(null);
  const [b, setB] = useState<Awaited<ReturnType<typeof getDropBundle>> | null>(null);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [me, setMe] = useState('');
  const [tab, setTab] = useState<(typeof TABS)[number]>('all');
  const [viewer, setViewer] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const bundle = await getDropBundle(id);
    setB(bundle);
    const ids = [...new Set([...bundle.contributions.map((c: any) => c.profile_id), ...bundle.members.map((m: any) => m.profile_id), ...bundle.comments.map((c: any) => c.profile_id)])];
    setProfiles(await getProfiles(ids as string[]));
  }, [id]);

  useEffect(() => {
    (async () => {
      try { setMe(await uid()); const d = await getDrop(id); setDrop(d); if (d) await load(); }
      finally { setLoading(false); }
    })();
    const ch = supabase.channel(`drop-${id}`);
    ['drop_contributions', 'drop_reactions', 'drop_comments', 'drop_poll_votes', 'drop_members'].forEach((t) =>
      ch.on('postgres_changes' as any, { event: '*', schema: 'public', table: t, filter: `drop_id=eq.${id}` }, () => load()));
    ch.subscribe();
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => { supabase.removeChannel(ch); clearInterval(t); };
  }, [id, load]);

  const items = useMemo(() => (b?.contributions || []).filter((c: any) => tab === 'all' || c.kind === tab), [b, tab]);
  const isMember = !!b?.members.some((m: any) => m.profile_id === me);
  const canAdd = drop && (drop.profile_id === me || drop.contribute === 'anyone' || (isMember && drop.contribute !== 'only_me'));
  void now;

  if (loading) return <div className="p-4 max-w-md mx-auto space-y-3"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-6 w-1/2" /><div className="grid grid-cols-2 gap-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-40" />)}</div></div>;
  if (!drop || !b) return <div className="p-8 text-center"><p className="font-bold">This Drop has expired or isn't visible to you.</p><button onClick={() => nav('/drops')} className="mt-4 text-primary">Discover Drops</button></div>;

  const left = timeLeft(drop.expires_at);
  const expired = left.ms <= 0;
  const myVote = b.votes.find((v: any) => v.profile_id === me)?.option_index;
  const run = (fn: () => Promise<any>, ok?: string) => fn().then(() => { ok && toast.success(ok); load(); }).catch((e) => toast.error(e.message || 'Something went wrong'));

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    setAdding(true);
    try { const url = await uploadDropMedia(f, f.name.split('.').pop() || 'bin'); await addContribution(id, { kind: kindFromFile(f), media_url: url }); toast.success('Added to the Drop'); load(); }
    catch (err: any) { toast.error(err.message || 'Upload failed'); } finally { setAdding(false); e.target.value = ''; }
  };

  const share = async () => {
    const url = `${window.location.origin}/drops/${id}`;
    try { navigator.share ? await navigator.share({ title: drop.title, url }) : await navigator.clipboard.writeText(url); toast.success('Link ready to share'); } catch { /* cancelled */ }
  };

  const avatars = b.members.slice(0, 5).map((m: any) => profiles[m.profile_id]).filter(Boolean);

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="relative h-56 bg-gradient-to-br from-primary/70 to-foreground">
        {drop.cover_url && <img src={drop.cover_url} className="absolute inset-0 w-full h-full object-cover" alt="" />}
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/90 to-foreground/20" />
        <div className="absolute inset-0 p-4 flex flex-col text-background max-w-md mx-auto">
          <div className="flex justify-between">
            <button onClick={() => nav(-1)} className="w-9 h-9 rounded-full bg-foreground/40 flex items-center justify-center" aria-label="Back"><ArrowLeft size={18} /></button>
            <span className="flex items-center gap-1 text-xs bg-foreground/50 rounded-full px-3 py-1"><Clock size={12} />{expired ? 'Expired' : left.label}</span>
          </div>
          <div className="mt-auto">
            <h1 className="text-2xl font-black flex items-center gap-2">{drop.title} <VerifiedBadge status={(drop as any).verification_status} reasons={(drop as any).verification_reasons} /></h1>
            {drop.challenge && <span className="inline-block text-[11px] font-bold bg-primary text-primary-foreground rounded-full px-2 py-0.5">#{drop.challenge}</span>}
            <p className="text-xs opacity-90 flex items-center gap-2 flex-wrap">
              {drop.location_name && <span className="flex items-center gap-1"><MapPin size={12} />{drop.location_name}</span>}
              <span>· {b.members.length} people here</span>
              {drop.music_title && <span className="flex items-center gap-1"><Music size={12} />{drop.music_title}</span>}
            </p>
            {drop.event_info?.name && <p className="text-xs flex items-center gap-1 mt-1"><CalendarDays size={12} />{drop.event_info.name} {drop.event_info.date && new Date(drop.event_info.date).toLocaleString()} {drop.event_info.venue}</p>}
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 space-y-4 mt-4">
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2">{avatars.map((p: any) => <img key={p.id} src={p.avatar_url} className="w-8 h-8 rounded-full border-2 border-background" alt={p.display_name} />)}</div>
          {b.members.length > 5 && <span className="text-xs text-muted-foreground">and {b.members.length - 5} others are here</span>}
          <div className="ml-auto flex gap-2">
            <button onClick={() => run(() => saveMemory(id), 'Saved to Memories')} className="p-2 rounded-full bg-muted" aria-label="Save to Memories"><Bookmark size={16} /></button>
            <button onClick={() => nav(`/drops/${id}/highlights`)} className="p-2 rounded-full bg-primary/20" aria-label="AI Highlights"><Sparkles size={16} /></button>
            <button onClick={share} className="p-2 rounded-full bg-muted" aria-label="Share"><Share2 size={16} /></button>
            {drop.profile_id !== me && !expired && (isMember
              ? <button onClick={() => run(() => leaveDrop(id))} className="px-4 py-1.5 rounded-full bg-muted text-sm font-semibold">Joined</button>
              : <button onClick={() => run(() => joinDrop(id), 'You joined the Drop!')} className="px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-sm font-bold">Join Drop</button>)}
          </div>
        </div>

        <EventStories dropId={id} isOwner={drop.profile_id === me} expired={expired} />

        {drop.caption && <p className="text-sm">{drop.caption}</p>}

        {drop.poll && (
          <div className="rounded-2xl border border-border p-3 space-y-2">
            <p className="font-semibold text-sm">{drop.poll.question}</p>
            {drop.poll.options.map((o, i) => {
              const n = b.votes.filter((v: any) => v.option_index === i).length;
              const pct = b.votes.length ? Math.round((n / b.votes.length) * 100) : 0;
              return (
                <button key={i} disabled={expired} onClick={() => run(() => vote(id, i))} className={`relative w-full text-left text-sm rounded-lg overflow-hidden border ${myVote === i ? 'border-primary' : 'border-border'}`}>
                  <span className="absolute inset-y-0 left-0 bg-primary/25" style={{ width: `${pct}%` }} />
                  <span className="relative flex justify-between p-2"><span>{o}</span><span>{pct}%</span></span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex gap-1 bg-muted rounded-full p-1">
          {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-1.5 rounded-full text-xs capitalize font-semibold ${tab === t ? 'bg-background shadow' : 'text-muted-foreground'}`}>{t === 'all' ? 'All' : t + 's'}</button>)}
        </div>

        {items.length === 0 ? <p className="text-center text-sm text-muted-foreground py-8">Nothing here yet — be the first to add to this Drop.</p> : (
          <div className="grid grid-cols-2 gap-2">
            {items.map((c: any, i: number) => (
              <button key={c.id} onClick={() => setViewer(i)} className="relative aspect-[3/4] rounded-xl overflow-hidden bg-muted text-left">
                {c.kind === 'photo' && <img src={c.media_url} className="w-full h-full object-cover" alt="" loading="lazy" />}
                {c.kind === 'video' && <video src={c.media_url} className="w-full h-full object-cover" muted playsInline />}
                {c.kind === 'text' && <p className="p-3 text-sm font-semibold">{c.text_content}</p>}
                {c.kind === 'voice' && <div className="h-full flex items-center justify-center text-3xl">🎙️</div>}
                <span className="absolute bottom-1 left-1 text-[10px] bg-foreground/60 text-background rounded-full px-2">@{profiles[c.profile_id]?.username}</span>
              </button>
            ))}
          </div>
        )}

        <div className="space-y-2">
          <h3 className="font-bold text-sm flex items-center gap-1"><MessageCircle size={14} /> Live chat</h3>
          {b.comments.slice(-30).map((c: any) => (
            <p key={c.id} className="text-sm"><span className="font-semibold">@{profiles[c.profile_id]?.username || 'user'}</span> {c.content}</p>
          ))}
        </div>
      </div>

      {!expired && (
        <div className="fixed bottom-0 inset-x-0 bg-background/95 backdrop-blur border-t border-border p-3">
          <div className="max-w-md mx-auto flex items-center gap-2">
            {canAdd && (
              <label className="w-10 h-10 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center cursor-pointer" aria-label="Add to the Drop">
                {adding ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                <input type="file" accept="image/*,video/*,audio/*" className="hidden" onChange={upload} disabled={adding} />
              </label>
            )}
            <form className="flex-1 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; const t = text; setText(''); run(() => comment(id, t)); }}>
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Add a reaction…" className="flex-1 rounded-full bg-muted px-4 text-sm h-10 outline-none" />
            </form>
            {EMOJIS.slice(0, 3).map((e) => <button key={e} onClick={() => run(() => react(id, e))} className="text-xl">{e}</button>)}
          </div>
        </div>
      )}

      {viewer !== null && items[viewer] && (
        <StoryViewer items={items} index={viewer} setIndex={setViewer} profiles={profiles} drop={drop} reactions={b.reactions}
          onReact={(cid, e) => run(() => react(id, e, cid))} onComment={(t) => run(() => comment(id, t), 'Sent')} />
      )}
    </div>
  );
};

const StoryViewer = ({ items, index, setIndex, profiles, drop, reactions, onReact, onComment }: any) => {
  const c = items[index];
  const [msg, setMsg] = useState('');
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    setProgress(0);
    if (c.kind === 'video' || c.kind === 'voice') return;
    const t = setInterval(() => setProgress((p) => {
      if (p >= 100) { clearInterval(t); index < items.length - 1 ? setIndex(index + 1) : setIndex(null); return 100; }
      return p + 2;
    }), 100);
    return () => clearInterval(t);
  }, [index, c.kind, items.length, setIndex]);
  const author = profiles[c.profile_id];
  const likes = reactions.filter((r: any) => r.contribution_id === c.id).length;
  const next = () => (index < items.length - 1 ? setIndex(index + 1) : setIndex(null));

  return (
    <div className="fixed inset-0 z-50 bg-foreground text-background flex flex-col">
      <div className="relative flex-1 max-w-md w-full mx-auto overflow-hidden">
        {c.kind === 'photo' && <img src={c.media_url} className="absolute inset-0 w-full h-full object-cover" alt="" />}
        {c.kind === 'video' && <video src={c.media_url} className="absolute inset-0 w-full h-full object-cover" autoPlay playsInline onEnded={next} />}
        {c.kind === 'text' && <div className="absolute inset-0 bg-gradient-to-br from-primary to-foreground flex items-center justify-center p-8 text-2xl font-black text-center">{c.text_content}</div>}
        {c.kind === 'voice' && <div className="absolute inset-0 bg-gradient-to-br from-primary to-foreground flex flex-col items-center justify-center gap-4"><span className="text-6xl">🎙️</span><audio src={c.media_url} controls autoPlay onEnded={next} /></div>}
        {(drop.stickers || []).map((s: any, i: number) => <span key={i} className="absolute text-3xl font-black drop-shadow-lg pointer-events-none" style={{ left: `${s.x}%`, top: `${s.y}%` }}>{s.text}</span>)}
        <button className="absolute inset-y-0 left-0 w-1/3" onClick={() => index > 0 && setIndex(index - 1)} aria-label="Previous" />
        <button className="absolute inset-y-0 right-0 w-1/3" onClick={next} aria-label="Next" />
        <div className="absolute top-0 inset-x-0 p-3 bg-gradient-to-b from-foreground/70 to-transparent">
          <div className="flex gap-1">{items.map((_: any, i: number) => <div key={i} className="h-0.5 flex-1 bg-background/30 rounded"><div className="h-full bg-background rounded" style={{ width: i < index ? '100%' : i === index ? `${progress}%` : '0%' }} /></div>)}</div>
          <div className="flex items-center gap-2 mt-3">
            {author && <img src={author.avatar_url} className="w-8 h-8 rounded-full" alt="" />}
            <span className="text-sm font-bold">{author?.display_name || 'User'}</span>
            <span className="text-xs opacity-70">· {drop.title}</span>
            <button onClick={() => setIndex(null)} className="ml-auto" aria-label="Close"><X size={22} /></button>
          </div>
        </div>
        <div className="absolute bottom-3 left-3 right-3 space-y-2 pointer-events-none">
          {c.text_content && c.kind !== 'text' && <p className="inline-block bg-foreground/70 rounded-lg px-2 py-1 font-bold">{c.text_content}</p>}
          {drop.location_name && <p className="flex items-center gap-1 text-sm bg-foreground/50 rounded-lg px-2 py-1 w-fit"><MapPin size={14} />{drop.location_name}</p>}
        </div>
      </div>
      <form className="max-w-md w-full mx-auto flex items-center gap-3 p-3" onSubmit={(e) => { e.preventDefault(); if (msg.trim()) { onComment(msg); setMsg(''); } }}>
        <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Send message" className="flex-1 h-11 rounded-full bg-transparent border border-background/40 px-4 text-sm outline-none" />
        <button type="button" onClick={() => onReact(c.id, '❤️')} className="flex flex-col items-center text-[10px]"><Heart size={22} />{likes}</button>
        {EMOJIS.slice(0, 2).map((e) => <button type="button" key={e} onClick={() => onReact(c.id, e)} className="text-xl">{e}</button>)}
      </form>
    </div>
  );
};

export default DropDetail;
