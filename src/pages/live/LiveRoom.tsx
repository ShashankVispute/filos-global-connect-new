import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { X, Users, Heart, Send, Loader2, Radio, Mic, MicOff, Video, VideoOff, Share2, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { getProfiles, uid } from '@/services/dropsApi';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import { getPosition, distanceM } from '@/lib/geo';

const db = supabase as any;
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };

/** Host: /live/new  ·  Viewer: /live/:id */
const LiveRoom = () => {
  const { id } = useParams();
  const nav = useNavigate();
  const isHostRoute = !id;
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const peers = useRef<Map<string, RTCPeerConnection>>(new Map());
  const channelRef = useRef<any>(null);
  const [me, setMe] = useState('');
  const [session, setSession] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [phase, setPhase] = useState<'setup' | 'starting' | 'live' | 'ended' | 'connecting'>(isHostRoute ? 'setup' : 'connecting');
  const [viewers, setViewers] = useState(0);
  const [comments, setComments] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [text, setText] = useState('');
  const [hearts, setHearts] = useState<number[]>([]);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [hasVideo, setHasVideo] = useState(false);
  const isHost = !!session && session.host_id === me;
  useEffect(() => { if (!hearts.length) return; const t = setTimeout(() => setHearts((h) => h.slice(1)), 1500); return () => clearTimeout(t); }, [hearts]);

  useEffect(() => { uid().then(setMe).catch(() => nav('/auth/login')); }, [nav]);

  // Host preview camera before going live (with audio-less fallback)
  useEffect(() => {
    if (!isHostRoute) return;
    let cancelled = false;
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
        if (cancelled) { s.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = s;
        if (videoRef.current) videoRef.current.srcObject = s;
        setHasVideo(true);
      } catch {
        try {
          const fallback = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          if (cancelled) { fallback.getTracks().forEach((t) => t.stop()); return; }
          streamRef.current = fallback;
          if (videoRef.current) videoRef.current.srcObject = fallback;
          setHasVideo(true);
          setMic(false);
        } catch {
          toast.error('Camera or microphone permission is needed to go live');
        }
      }
    })();
    return () => { cancelled = true; streamRef.current?.getTracks().forEach((t) => t.stop()); };
  }, [isHostRoute]);

  // Viewer: load session
  useEffect(() => {
    if (isHostRoute || !id) return;
    db.from('live_sessions').select('*').eq('id', id).maybeSingle().then(({ data }: any) => {
      if (!data) { toast.error('Live not found'); nav('/live'); return; }
      setSession(data);
      if (data.status !== 'live') setPhase('ended');
    });
  }, [id, isHostRoute, nav]);

  const addProfiles = async (ids: string[]) => {
    const missing = ids.filter((x) => x && !profiles[x]);
    if (missing.length) { const p = await getProfiles(missing); setProfiles((prev) => ({ ...prev, ...p })); }
  };

  // Connect realtime once session + me known
  useEffect(() => {
    if (!session || !me || session.status !== 'live') return;
    const sid = session.id;
    const host = session.host_id === me;
    db.from('live_comments').select('*').eq('session_id', sid).order('created_at').limit(100).then(({ data }: any) => {
      setComments(data || []); addProfiles([...(data || []).map((c: any) => c.profile_id), session.host_id]);
    });

    const ch = supabase.channel(`live-${sid}`, { config: { presence: { key: me }, broadcast: { self: false } } });
    channelRef.current = ch;
    const send = (event: string, payload: any) => ch.send({ type: 'broadcast', event, payload });

    const makePeer = (remote: string) => {
      peers.current.get(remote)?.close();
      const pc = new RTCPeerConnection(ICE);
      peers.current.set(remote, pc);
      pc.onicecandidate = (e) => e.candidate && send('ice', { from: me, to: remote, candidate: e.candidate.toJSON() });
      return pc;
    };

    ch.on('presence', { event: 'sync' }, () => {
      const n = Object.keys(ch.presenceState()).filter((k) => k !== session.host_id).length;
      setViewers(n);
      if (host) db.from('live_sessions').update({ peak_viewers: Math.max(session.peak_viewers || 0, n) }).eq('id', sid).then(() => {});
    });
    ch.on('presence', { event: 'leave' }, ({ key }: any) => { if (host) { peers.current.get(key)?.close(); peers.current.delete(key); } });

    ch.on('broadcast', { event: 'want' }, async ({ payload }: any) => {
      if (!host || !streamRef.current) return;
      const pc = makePeer(payload.from);
      streamRef.current.getTracks().forEach((t) => pc.addTrack(t, streamRef.current!));
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      send('offer', { from: me, to: payload.from, sdp: offer });
    });
    ch.on('broadcast', { event: 'offer' }, async ({ payload }: any) => {
      if (host || payload.to !== me) return;
      const pc = makePeer(payload.from);
      pc.ontrack = (e) => { if (videoRef.current) { videoRef.current.srcObject = e.streams[0]; setHasVideo(true); setPhase('live'); } };
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') toast.error('Connection to the live failed. Try reopening.'); };
      await pc.setRemoteDescription(payload.sdp);
      const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
      send('answer', { from: me, to: payload.from, sdp: ans });
    });
    ch.on('broadcast', { event: 'answer' }, async ({ payload }: any) => {
      if (payload.to !== me) return;
      await peers.current.get(payload.from)?.setRemoteDescription(payload.sdp);
    });
    ch.on('broadcast', { event: 'ice' }, async ({ payload }: any) => {
      if (payload.to !== me) return;
      try { await peers.current.get(payload.from)?.addIceCandidate(payload.candidate); } catch { /* ignore */ }
    });
    ch.on('broadcast', { event: 'heart' }, () => setHearts((h) => [...h.slice(-15), Date.now() + Math.random()]));
    ch.on('broadcast', { event: 'host-ready' }, () => { if (!host) send('want', { from: me }); });

    ch.on('postgres_changes' as any, { event: 'INSERT', schema: 'public', table: 'live_comments', filter: `session_id=eq.${sid}` }, ({ new: c }: any) => {
      setComments((prev) => (prev.some((x) => x.id === c.id) ? prev : [...prev.slice(-99), c]));
      addProfiles([c.profile_id]);
    });
    ch.on('postgres_changes' as any, { event: 'UPDATE', schema: 'public', table: 'live_sessions', filter: `id=eq.${sid}` }, ({ new: s }: any) => {
      if (s.status !== 'live') { setPhase('ended'); peers.current.forEach((p) => p.close()); }
    });

    ch.subscribe(async (status) => {
      if (status !== 'SUBSCRIBED') return;
      await ch.track({ at: Date.now() });
      if (host) send('host-ready', {}); else send('want', { from: me });
    });

    const pcs = peers.current;
    return () => { pcs.forEach((p) => p.close()); pcs.clear(); supabase.removeChannel(ch); channelRef.current = null; };
  }, [session?.id, session?.status, me]); // eslint-disable-line react-hooks/exhaustive-deps

  // End live if host closes the tab
  useEffect(() => {
    if (!isHost || phase !== 'live') return;
    const onUnload = () => { db.from('live_sessions').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', session.id); };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [isHost, phase, session?.id]);

  const goLive = async () => {
    if (!title.trim()) return toast.error('Give your live a title');
    if (!streamRef.current) return toast.error('Allow camera access first');
    setPhase('starting');
    const pos = await getPosition();
    if (!pos) toast('Location off — your live will show as unverified');
    let eventId: string | null = null;
    if (pos) {
      const { data: ds } = await db.from('drops').select('id, lat, lng').gt('expires_at', new Date().toISOString()).not('lat', 'is', null).limit(200);
      const near = (ds || []).map((d: any) => ({ id: d.id, dist: distanceM(pos, { lat: d.lat, lng: d.lng }) })).filter((d: any) => d.dist <= 1000).sort((a: any, b: any) => a.dist - b.dist)[0];
      eventId = near?.id ?? null;
    }
    const { data, error } = await db.from('live_sessions').insert({ host_id: me, title: title.trim().slice(0, 80), lat: pos?.lat ?? null, lng: pos?.lng ?? null, event_drop_id: eventId }).select().single();
    if (error) { setPhase('setup'); return toast.error('Could not start live'); }
    setSession(data); setPhase('live'); toast.success("You're live!");
  };

  const endLive = async () => {
    await db.from('live_sessions').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', session.id);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setPhase('ended');
  };

  const leave = () => nav('/live');

  const sendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim(); if (!t || !session) return;
    setText('');
    const { data, error } = await db.from('live_comments').insert({ session_id: session.id, profile_id: me, content: t.slice(0, 300) }).select().single();
    if (error) { toast.error('Comment failed'); setText(t); return; }
    setComments((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev.slice(-99), data]));
  };

  const heart = () => { channelRef.current?.send({ type: 'broadcast', event: 'heart', payload: {} }); setHearts((h) => [...h.slice(-15), Date.now() + Math.random()]); };
  const toggle = (kind: 'audio' | 'video') => {
    streamRef.current?.getTracks().filter((t) => t.kind === kind).forEach((t) => { t.enabled = !t.enabled; });
    kind === 'audio' ? setMic((m) => !m) : setCam((c) => !c);
  };

  const shareLive = async () => {
    const url = `${window.location.origin}/live/${session?.id}`;
    try { await navigator.share({ title: session?.title || 'Live', url }); }
    catch { await navigator.clipboard.writeText(url); toast.success('Link copied!'); }
  };

  const host = profiles[session?.host_id];

  return (
    <div className="fixed inset-0 bg-foreground text-background flex flex-col">
      <div className="relative flex-1 max-w-md w-full mx-auto overflow-hidden">
        <video ref={videoRef} autoPlay playsInline muted={isHostRoute} className={`absolute inset-0 w-full h-full object-cover ${isHostRoute ? '-scale-x-100' : ''}`} />
        {!hasVideo && phase !== 'ended' && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm opacity-80"><Loader2 className="animate-spin" />{isHostRoute ? 'Starting camera…' : 'Connecting to live…'}</div>}

        <div className="absolute top-0 inset-x-0 p-3 flex items-center gap-2 bg-gradient-to-b from-foreground/70 to-transparent">
          {host && <img src={host.avatar_url} className="w-8 h-8 rounded-full" alt="" />}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold truncate flex items-center gap-1">{session?.title || 'New live'} {session && <VerifiedBadge status={session.verification_status} reasons={session.verification_reasons} />}</p>
            {host && <p className="text-[11px] opacity-80">@{host.username}</p>}
          </div>
          {phase === 'live' && <span className="px-2 py-0.5 rounded bg-destructive text-destructive-foreground text-xs font-bold">LIVE</span>}
          {session && <span className="flex items-center gap-1 text-xs bg-foreground/50 rounded px-2 py-0.5"><Users size={12} />{viewers}</span>}
          {phase === 'live' && session && (
            <button onClick={shareLive} aria-label="Share live" className="p-1 rounded-full hover:bg-white/20 transition-colors">
              <Share2 size={17} />
            </button>
          )}
          <button onClick={isHost && phase === 'live' ? endLive : leave} aria-label={isHost ? 'End live' : 'Leave live'}><X size={22} /></button>
        </div>

        {hearts.map((h) => (
          <span
            key={h}
            className="absolute bottom-28 text-3xl pointer-events-none animate-heart-float"
            style={{ right: `${16 + (h % 1) * 48}px` }}
          >
            ❤️
          </span>
        ))}

        {phase === 'setup' || phase === 'starting' ? (
          <div className="absolute bottom-0 inset-x-0 p-4 space-y-3 bg-gradient-to-t from-foreground/90 to-transparent">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="What's your live about?" className="w-full h-11 rounded-xl bg-background text-foreground px-3 text-sm" />
            <button onClick={goLive} disabled={phase === 'starting'} className="w-full h-12 rounded-xl bg-destructive text-destructive-foreground font-bold flex items-center justify-center gap-2 disabled:opacity-60">
              {phase === 'starting' ? <Loader2 size={16} className="animate-spin" /> : <Radio size={18} />} Go Live
            </button>
          </div>
        ) : phase === 'ended' ? (
          <div className="absolute inset-0 bg-foreground/90 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-xl font-black">This live has ended</p>
            {session && <p className="text-sm opacity-80">{comments.length} comments · peak {Math.max(session.peak_viewers || 0, viewers)} viewers</p>}
            <button onClick={leave} className="px-5 py-2 rounded-full bg-primary text-primary-foreground font-bold">Back to Lives</button>
          </div>
        ) : (
          <div className="absolute bottom-0 inset-x-0 p-3 space-y-2 bg-gradient-to-t from-foreground/80 to-transparent">
            <div className="max-h-48 overflow-y-auto space-y-1 flex flex-col justify-end">
              {comments.slice(-30).map((c) => <p key={c.id} className="text-sm"><b>@{profiles[c.profile_id]?.username || 'user'}</b> {c.content}</p>)}
            </div>
            <div className="flex items-center gap-2">
              <form onSubmit={sendComment} className="flex-1 flex gap-2">
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Say something…" className="flex-1 h-10 rounded-full bg-transparent border border-background/40 px-4 text-sm outline-none" />
                <button aria-label="Send comment" className="p-2"><Send size={18} /></button>
              </form>
              {isHost ? <>
                <button onClick={() => toggle('audio')} aria-label="Toggle mic" className="p-2">{mic ? <Mic size={20} /> : <MicOff size={20} />}</button>
                <button onClick={() => toggle('video')} aria-label="Toggle camera" className="p-2">{cam ? <Video size={20} /> : <VideoOff size={20} />}</button>
              </> : <button onClick={heart} aria-label="Send heart" className="p-2"><Heart size={22} /></button>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveRoom;
