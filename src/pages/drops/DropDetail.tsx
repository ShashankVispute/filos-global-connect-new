import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getStoryFontClass, getStoryTextStyles } from '@/components/home/storyOverlays';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Sparkles, ArrowLeft, MapPin, Music, Plus, Heart, MessageCircle,
  Share2, Bookmark, X, Loader2, Clock, CalendarDays, LayoutGrid, Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import EventStories from '@/components/drops/EventStories';
import {
  Drop, getDrop, getDropBundle, getProfiles, joinDrop, leaveDrop, react, comment, vote, saveMemory,
  addContribution, uploadDropMedia, kindFromFile, timeLeft, uid, deleteDrop,
} from '@/services/dropsApi';

const TABS = ['all', 'photo', 'video', 'text', 'voice'] as const;
const EMOJIS = ['🔥', '❤️', '😍', '😂'];

function formatHMS(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return { h, m, s, label: `${h}:${m}:${s}` };
}

const DropDetail = () => {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const [drop, setDrop] = useState<Drop | null>(null);
  const [b, setB] = useState<Awaited<ReturnType<typeof getDropBundle>> | null>(null);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [me, setMe] = useState('');
  const [tab, setTab] = useState<(typeof TABS)[number]>('all');
  const [slideIndex, setSlideIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);

  const [sheet, setSheet] = useState<'none' | 'grid' | 'comments' | 'expiry'>('none');
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState(false);
  const [minimizing, setMinimizing] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState<{ id: number; emoji: string; x: number }[]>([]);
  const [now, setNow] = useState(Date.now());
  const [dropAudioPlaying, setDropAudioPlaying] = useState(false);
  const dropAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (dropAudioRef.current) {
        dropAudioRef.current.pause();
        dropAudioRef.current = null;
      }
    };
  }, []);

  const toggleDropMusic = () => {
    if (!drop?.music_preview_url) return;
    if (dropAudioPlaying && dropAudioRef.current) {
      dropAudioRef.current.pause();
      setDropAudioPlaying(false);
      return;
    }
    if (dropAudioRef.current) dropAudioRef.current.pause();
    const startSec = Math.max(0, drop.music_start_seconds ?? 0);
    const clipSec = Math.max(5, drop.music_duration_seconds ?? 15);
    const endSec = Math.min(30, startSec + clipSec);
    const audio = new Audio(drop.music_preview_url);
    audio.volume = 0.65;
    audio.onloadedmetadata = () => {
      if (startSec > 0 && startSec < (audio.duration || 30)) audio.currentTime = startSec;
    };
    audio.ontimeupdate = () => {
      if (audio.currentTime >= endSec) audio.currentTime = startSec;
    };
    audio.play().then(() => setDropAudioPlaying(true)).catch(() => setDropAudioPlaying(false));
    dropAudioRef.current = audio;
  };
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const bundle = await getDropBundle(id);
    setB(bundle);
    const ids = [
      ...new Set([
        ...bundle.contributions.map((c: any) => c.profile_id),
        ...bundle.members.map((m: any) => m.profile_id),
        ...bundle.comments.map((c: any) => c.profile_id),
      ]),
    ];
    setProfiles(await getProfiles(ids as string[]));
  }, [id]);

  useEffect(() => {
    (async () => {
      try {
        setMe(await uid());
        const d = await getDrop(id);
        setDrop(d);
        if (d) await load();
      } finally {
        setLoading(false);
      }
    })();
    const ch = supabase.channel(`drop-${id}`);
    ['drop_contributions', 'drop_reactions', 'drop_comments', 'drop_poll_votes', 'drop_members'].forEach((t) =>
      ch.on('postgres_changes' as any, { event: '*', schema: 'public', table: t, filter: `drop_id=eq.${id}` }, () => load())
    );
    ch.subscribe();
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      supabase.removeChannel(ch);
      clearInterval(t);
    };
  }, [id, load]);

  const allItems = useMemo(() => b?.contributions || [], [b]);
  const filteredItems = useMemo(
    () => allItems.filter((c: any) => tab === 'all' || c.kind === tab),
    [allItems, tab]
  );

  // Active slide in full-screen story mode
  const activeSlide = allItems[slideIndex] || null;

  useEffect(() => {
    if (slideIndex >= allItems.length && allItems.length > 0) {
      setSlideIndex(0);
    }
  }, [allItems.length, slideIndex]);

  const minimizeDrop = useCallback(() => {
    if (minimizing) return;
    setMinimizing(true);
    try {
      const raw = localStorage.getItem('filos_watched_drops');
      const watched: string[] = raw ? JSON.parse(raw) : [];
      if (id && !watched.includes(id)) {
        localStorage.setItem('filos_watched_drops', JSON.stringify([...watched.slice(-49), id]));
      }
    } catch {
      // ignore storage errors
    }
    setTimeout(() => {
      if (window.history.length > 1) nav(-1);
      else nav('/');
    }, 240);
  }, [id, minimizing, nav]);

  // Story auto-advance timer; minimizes after watching the last moment
  useEffect(() => {
    setProgress(0);
    if (loading || !drop || sheet !== 'none' || paused || minimizing) return;
    if (activeSlide?.kind === 'video' || activeSlide?.kind === 'voice') return;

    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          if (allItems.length === 0 || slideIndex >= allItems.length - 1) {
            clearInterval(timer);
            minimizeDrop();
            return 100;
          }
          setSlideIndex((prev) => prev + 1);
          return 0;
        }
        return p + 2;
      });
    }, 120);
    return () => clearInterval(timer);
  }, [slideIndex, allItems.length, activeSlide?.kind, sheet, paused, loading, drop, minimizing, minimizeDrop]);

  const isMember = !!b?.members.some((m: any) => m.profile_id === me);
  const canAdd =
    drop &&
    (drop.profile_id === me ||
      drop.contribute === 'anyone' ||
      (isMember && drop.contribute !== 'only_me'));
  void now;

  // If the 24-hour timer hits 0 while viewing, delete if owner and close
  useEffect(() => {
    if (!drop) return;
    if (new Date(drop.expires_at).getTime() <= Date.now()) {
      if (drop.profile_id === me) {
        deleteDrop(drop.id).catch(() => {});
      }
      toast.info('This Drop reached 24 hours and was deleted.');
      nav('/drops', { replace: true });
    }
  }, [drop, me, now, nav]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[#080612] p-4 flex flex-col justify-between max-w-md mx-auto">
        <Skeleton className="h-12 w-full bg-white/10" />
        <Skeleton className="h-24 w-full bg-white/10" />
      </div>
    );
  }

  if (!drop || !b) {
    return (
      <div className="fixed inset-0 bg-[#080612] text-white flex flex-col items-center justify-center p-8 text-center">
        <p className="font-bold text-lg">This Drop has expired or isn&apos;t visible to you.</p>
        <button
          onClick={() => nav('/drops')}
          className="mt-4 px-5 py-2.5 rounded-full bg-violet-600 text-white font-bold text-sm"
        >
          Discover Drops
        </button>
      </div>
    );
  }

  const left = timeLeft(drop.expires_at);
  const hms = formatHMS(left.ms);
  const expired = left.ms <= 0;
  const myVote = b.votes.find((v: any) => v.profile_id === me)?.option_index;
  const run = (fn: () => Promise<any>, ok?: string) =>
    fn()
      .then(() => {
        if (ok) toast.success(ok);
        load();
      })
      .catch((e) => toast.error(e.message || 'Something went wrong'));

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setAdding(true);
    try {
      const url = await uploadDropMedia(f, f.name.split('.').pop() || 'bin');
      await addContribution(id, { kind: kindFromFile(f), media_url: url });
      toast.success('Added to the Drop');
      await load();
      setSlideIndex(allItems.length);
    } catch (err: any) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setAdding(false);
      e.target.value = '';
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/drops/${id}`;
    try {
      if (navigator.share) await navigator.share({ title: drop.title, url });
      else await navigator.clipboard.writeText(url);
      toast.success('Link ready to share');
    } catch {
      /* cancelled */
    }
  };

  const avatars = b.members
    .slice(0, 5)
    .map((m: any) => profiles[m.profile_id])
    .filter(Boolean);

  const slideAuthor = activeSlide ? profiles[activeSlide.profile_id] : profiles[drop.profile_id];
  const latestComment = b.comments[b.comments.length - 1];
  const slideCount = Math.max(1, allItems.length);

  // Per-slide reaction count (starts at 0 for each new moment/drop)
  const slideReactions = b.reactions.filter((r: any) =>
    activeSlide ? r.contribution_id === activeSlide.id : !r.contribution_id
  );
  const heartCount = slideReactions.length;
  const hasLiked = slideReactions.some((r: any) => r.profile_id === me && r.emoji === '❤️');

  const triggerEmojiBurst = (emoji: string) => {
    const idBase = Date.now() + Math.random();
    const burst = [0, 1, 2].map((idx) => ({
      id: idBase + idx * 0.01,
      emoji,
      x: 55 + Math.random() * 32,
    }));
    setFloatingEmojis((prev) => [...prev.slice(-18), ...burst]);
    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((item) => !burst.some((bItem) => bItem.id === item.id)));
    }, 1250);
  };

  const handleReact = (emoji: string) => {
    triggerEmojiBurst(emoji);
    run(() => react(id, emoji, activeSlide?.id));
  };

  const openUserProfile = (profileId?: string) => {
    if (!profileId) return;
    nav(`/creator/${profileId}`);
  };

  const goPrev = () => setSlideIndex((i) => (i > 0 ? i - 1 : 0));
  const goNext = () => {
    if (allItems.length === 0 || slideIndex >= allItems.length - 1) {
      minimizeDrop();
    } else {
      setSlideIndex((i) => i + 1);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#080612] text-white flex flex-col transition-all duration-200 ease-out ${
        minimizing ? 'scale-90 opacity-0 translate-y-8' : 'scale-100 opacity-100 translate-y-0'
      }`}
    >
      {/* Centered Mobile Story Frame */}
      <div
        className="relative flex-1 w-full max-w-md mx-auto overflow-hidden bg-[#0E0B1A]"
        onMouseDown={() => setPaused(true)}
        onMouseUp={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        {/* Full-Screen Story Media Background */}
        {activeSlide ? (
          <>
            {activeSlide.kind === 'photo' && (
              <img
                src={activeSlide.media_url}
                className="absolute inset-0 w-full h-full object-cover"
                alt={drop.title}
              />
            )}
            {activeSlide.kind === 'video' && (
              <video
                src={activeSlide.media_url}
                className="absolute inset-0 w-full h-full object-cover"
                autoPlay
                playsInline
                onEnded={goNext}
              />
            )}
            {activeSlide.kind === 'text' && (
              <div className="absolute inset-0 bg-gradient-to-br from-violet-700 via-fuchsia-600 to-indigo-900 flex items-center justify-center p-8 text-2xl font-black text-center">
                {activeSlide.text_content}
              </div>
            )}
            {activeSlide.kind === 'voice' && (
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-violet-800 to-fuchsia-900 flex flex-col items-center justify-center gap-4 p-6">
                <span className="text-6xl">🎙️</span>
                <audio src={activeSlide.media_url} controls autoPlay onEnded={goNext} />
              </div>
            )}
          </>
        ) : drop.cover_url ? (
          <img
            src={drop.cover_url}
            className="absolute inset-0 w-full h-full object-cover"
            alt={drop.title}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-violet-700 via-fuchsia-600 to-orange-500" />
        )}

        {/* Top & Bottom Gradient Scrims */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/85 pointer-events-none" />

        {/* Drop Stickers */}
        {(drop.stickers || []).map((s: any, i: number) => (
          <span
            key={i}
            className="absolute text-3xl font-black drop-shadow-lg pointer-events-none"
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
          >
            {s.text}
          </span>
        ))}

        {/* Left/Right Tap Zones for Story Navigation */}
        {allItems.length > 1 && (
          <>
            <button
              onClick={goPrev}
              className="absolute inset-y-20 left-0 w-1/3 z-10"
              aria-label="Previous moment"
            />
            <button
              onClick={goNext}
              className="absolute inset-y-20 right-14 w-1/3 z-10"
              aria-label="Next moment"
            />
          </>
        )}

        {/* TOP BAR: Story Progress Bars + Drop Title + Countdown + Join */}
        <div className="relative z-20 p-3 pt-3 space-y-2.5">
          {/* Story Progress Bars */}
          <div className="flex gap-1">
            {Array.from({ length: slideCount }).map((_, i) => (
              <div key={i} className="h-[3px] flex-1 bg-white/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-100"
                  style={{
                    width:
                      i < slideIndex
                        ? '100%'
                        : i === slideIndex
                        ? `${progress}%`
                        : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Header Row */}
          <div className="flex items-center gap-2">
            <button
              onClick={minimizeDrop}
              className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center shrink-0"
              aria-label="Minimize"
            >
              <ArrowLeft size={18} />
            </button>

            <div className="flex-1 min-w-0">
              <h1 className="text-sm sm:text-base font-black truncate flex items-center gap-1.5">
                {drop.title}
                <VerifiedBadge
                  status={(drop as any).verification_status}
                  reasons={(drop as any).verification_reasons}
                />
              </h1>
              <p className="text-[11px] text-white/80 flex items-center gap-1.5 truncate">
                {drop.location_name && (
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin size={10} />
                    {drop.location_name}
                  </span>
                )}
                <span>· {b.members.length} people here</span>
              </p>
            </div>

            {/* Countdown Pill (opens Screen 6 Expiry Modal) */}
            <button
              onClick={() => setSheet('expiry')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/50 border border-white/20 text-[11px] font-mono font-bold shrink-0"
            >
              <Clock size={11} className="text-violet-300" />
              <span>{expired ? '00:00:00' : hms.label}</span>
            </button>

            {/* Join / Joined Pill */}
            {drop.profile_id !== me && !expired && (
              <button
                onClick={() =>
                  isMember
                    ? run(() => leaveDrop(id))
                    : run(() => joinDrop(id), 'You joined the Drop!')
                }
                className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                  isMember
                    ? 'bg-white/20 text-white'
                    : 'bg-violet-600 hover:bg-violet-500 text-white'
                }`}
              >
                {isMember ? 'Joined' : 'Join'}
              </button>
            )}
          </div>

          {/* Metadata Pills (Challenge / Music / Event) */}
          <div className="flex flex-wrap gap-1.5">
            {drop.challenge && (
              <span className="px-2 py-0.5 rounded-full bg-violet-600/85 text-[10px] font-bold">
                #{drop.challenge}
              </span>
            )}
            {drop.music_title && (
              <button
                type="button"
                onClick={toggleDropMusic}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-[10px] font-semibold hover:bg-black/75 transition-colors"
              >
                {drop.music_cover ? (
                  <img src={drop.music_cover} alt="" className="w-3.5 h-3.5 rounded-full object-cover" />
                ) : (
                  <Music size={10} />
                )}
                <span>
                  {drop.music_title}
                  {drop.music_artist ? ` · ${drop.music_artist}` : ''}
                  {drop.music_preview_url ? (dropAudioPlaying ? ' (Playing)' : ' ▶') : ''}
                </span>
              </button>
            )}
            {drop.event_info?.name && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/45 text-[10px] font-semibold">
                <CalendarDays size={10} />
                {drop.event_info.name}
              </span>
            )}
          </div>
        </div>

        {/* Drop Creative Overlays (Drawing & Styled Text Stickers) */}
        {drop.overlays?.drawingDataUrl && (
          <img
            src={drop.overlays.drawingDataUrl}
            alt=""
            className="pointer-events-none absolute inset-0 w-full h-full object-contain z-[15]"
          />
        )}
        {drop.overlays?.texts?.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-none absolute z-[16] -translate-x-1/2 -translate-y-1/2 text-center max-w-[85%] break-words whitespace-pre-wrap ${getStoryFontClass(item.font)}`}
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              ...getStoryTextStyles(item),
            }}
          >
            {item.text}
          </div>
        ))}

        {/* Floating Reaction Popups */}
        {floatingEmojis.map((item) => (
          <span
            key={item.id}
            className="absolute bottom-24 z-30 text-3xl pointer-events-none select-none animate-float-reaction"
            style={{ left: `${item.x}%` }}
          >
            {item.emoji}
          </span>
        ))}

        {/* RIGHT-SIDE VERTICAL ENGAGEMENT STACK (Screen 4) */}
        <div className="absolute right-3 bottom-24 z-20 flex flex-col items-center gap-4">
          <button
            onClick={() => handleReact('❤️')}
            className="flex flex-col items-center gap-0.5 group"
          >
            <span className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center group-hover:scale-110 active:scale-95 transition-transform">
              <Heart
                size={20}
                className={hasLiked ? 'text-rose-500 fill-rose-500' : 'text-white'}
              />
            </span>
            <span className="text-[11px] font-bold">{heartCount}</span>
          </button>

          <button
            onClick={() => setSheet('comments')}
            className="flex flex-col items-center gap-0.5 group"
          >
            <span className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center group-hover:scale-110 transition-transform">
              <MessageCircle size={20} />
            </span>
            <span className="text-[11px] font-bold">{b.comments.length}</span>
          </button>

          <button
            onClick={() => setSheet('grid')}
            className="flex flex-col items-center gap-0.5 group"
          >
            <span className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center group-hover:scale-110 transition-transform">
              <LayoutGrid size={20} />
            </span>
            <span className="text-[11px] font-bold">{allItems.length}</span>
          </button>

          <button
            onClick={() => nav(`/drops/${id}/highlights`)}
            className="flex flex-col items-center gap-0.5 group"
            aria-label="AI Highlights"
          >
            <span className="w-11 h-11 rounded-full bg-violet-600/85 backdrop-blur-md border border-violet-300/30 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Sparkles size={19} />
            </span>
            <span className="text-[10px] font-bold">AI</span>
          </button>

          <button
            onClick={() => run(async () => { await saveMemory(id); setSaved(true); }, 'Saved to Memories')}
            className={`w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center hover:scale-110 transition-transform ${
              saved ? 'bg-violet-600 border-violet-300 text-white' : 'bg-black/45 border-white/15'
            }`}
            aria-label="Save to Memories"
          >
            <Bookmark size={18} className={saved ? 'fill-white' : ''} />
          </button>

          <button
            onClick={share}
            className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center hover:scale-110 transition-transform"
            aria-label="Share"
          >
            <Share2 size={18} />
          </button>
        </div>

        {/* BOTTOM STORY OVERLAY: Contributor + Latest Comment + Reaction Bar */}
        <div className="absolute bottom-0 inset-x-0 z-20 p-3.5 space-y-2.5">
          {/* Contributor & Caption */}
          <div className="pr-14 space-y-1">
            {slideAuthor && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openUserProfile(slideAuthor.id)}
                  className="flex items-center gap-2 hover:opacity-85 transition-opacity"
                >
                  <img
                    src={slideAuthor.avatar_url || '/placeholder.svg'}
                    alt=""
                    className="w-7 h-7 rounded-full border border-white/60 object-cover"
                  />
                  <span className="text-xs font-extrabold underline-offset-2 hover:underline">
                    @{slideAuthor.username}
                  </span>
                </button>
                {avatars.length > 1 && (
                  <button
                    onClick={() => setSheet('grid')}
                    className="text-[11px] text-violet-300 font-semibold underline"
                  >
                    View all {allItems.length} moments
                  </button>
                )}
              </div>
            )}

            {(activeSlide?.text_content && activeSlide.kind !== 'text') || drop.caption ? (
              <p className="text-xs text-white/95 font-medium line-clamp-2">
                {activeSlide?.text_content || drop.caption}
              </p>
            ) : null}

            {latestComment && (
              <button
                onClick={() => setSheet('comments')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm text-xs text-white/90 max-w-full truncate"
              >
                <span className="font-bold text-violet-300">
                  @{profiles[latestComment.profile_id]?.username || 'user'}
                </span>
                <span className="truncate">{latestComment.content}</span>
              </button>
            )}
          </div>

          {/* Bottom Reaction & Add Bar */}
          {!expired && (
            <div className="flex items-center gap-2">
              {canAdd && (
                <label
                  className="w-10 h-10 shrink-0 rounded-full bg-violet-600 text-white flex items-center justify-center cursor-pointer shadow-lg hover:bg-violet-500 transition-colors"
                  aria-label="Add to the Drop"
                >
                  {adding ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                  <input
                    type="file"
                    accept="image/*,video/*,audio/*"
                    className="hidden"
                    onChange={upload}
                    disabled={adding}
                  />
                </label>
              )}

              <form
                className="flex-1 flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/20 px-3.5 h-10"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim()) return;
                  const t = text;
                  setText('');
                  run(() => comment(id, t), 'Comment posted');
                }}
              >
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={500}
                  placeholder="Add a reaction…"
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-white/60 outline-none"
                />
                {text.trim() && (
                  <button type="submit" aria-label="Send">
                    <Send size={14} className="text-violet-300" />
                  </button>
                )}
              </form>

              {EMOJIS.slice(0, 3).map((e) => (
                <button
                  key={e}
                  onClick={() => handleReact(e)}
                  className="text-xl hover:scale-125 active:scale-90 transition-transform"
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* SHEET 1: OTHERS JOIN / COLLABORATIVE GRID (Screen 3) */}
        {sheet === 'grid' && (
          <div className="absolute inset-0 z-30 bg-[#0D0A18]/95 backdrop-blur-xl flex flex-col p-4 animate-in slide-in-from-bottom-6 duration-200">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-black">{drop.title}</h2>
                <p className="text-xs text-white/70">
                  {b.members.length} joined · {allItems.length} moments
                </p>
              </div>
              <button
                onClick={() => setSheet('none')}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            {/* Member Avatars */}
            {avatars.length > 0 && (
              <div className="flex items-center gap-2 mb-3">
                <div className="flex -space-x-2">
                  {avatars.map((p: any) => (
                    <img
                      key={p.id}
                      src={p.avatar_url || '/placeholder.svg'}
                      className="w-8 h-8 rounded-full border-2 border-[#0D0A18] object-cover"
                      alt={p.display_name}
                    />
                  ))}
                </div>
                {b.members.length > 5 && (
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
                    +{b.members.length - 5}
                  </span>
                )}
              </div>
            )}

            <EventStories dropId={id} isOwner={drop.profile_id === me} expired={expired} />

            {/* Filter Tabs */}
            <div className="flex gap-1 bg-white/10 rounded-full p-1 my-3">
              {TABS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex-1 py-1.5 rounded-full text-xs capitalize font-bold ${
                    tab === t ? 'bg-violet-600 text-white' : 'text-white/70'
                  }`}
                >
                  {t === 'all' ? 'All' : t + 's'}
                </button>
              ))}
            </div>

            {/* Grid of Contributions + Add Tile */}
            <div className="flex-1 overflow-y-auto grid grid-cols-3 gap-2 content-start pb-6">
              {canAdd && !expired && (
                <label className="aspect-[3/4] rounded-xl border-2 border-dashed border-violet-400/60 bg-violet-500/10 flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-violet-500/20">
                  {adding ? <Loader2 size={20} className="animate-spin" /> : <Plus size={22} />}
                  <span className="text-[11px] font-bold">Add</span>
                  <input
                    type="file"
                    accept="image/*,video/*,audio/*"
                    className="hidden"
                    onChange={upload}
                    disabled={adding}
                  />
                </label>
              )}

              {filteredItems.map((c: any) => {
                const origIdx = allItems.findIndex((x: any) => x.id === c.id);
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      if (origIdx >= 0) setSlideIndex(origIdx);
                      setSheet('none');
                    }}
                    className="relative aspect-[3/4] rounded-xl overflow-hidden bg-white/10 text-left"
                  >
                    {c.kind === 'photo' && (
                      <img src={c.media_url} className="w-full h-full object-cover" alt="" />
                    )}
                    {c.kind === 'video' && (
                      <video src={c.media_url} className="w-full h-full object-cover" muted playsInline />
                    )}
                    {c.kind === 'text' && (
                      <p className="p-2 text-xs font-bold line-clamp-4">{c.text_content}</p>
                    )}
                    {c.kind === 'voice' && (
                      <div className="h-full flex items-center justify-center text-2xl">🎙️</div>
                    )}
                    <span className="absolute bottom-1 left-1 text-[9px] bg-black/70 text-white rounded-full px-1.5 py-0.5 truncate max-w-[90%]">
                      @{profiles[c.profile_id]?.username}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SHEET 2: LIVE COMMENTS & POLLS */}
        {sheet === 'comments' && (
          <div className="absolute inset-x-0 bottom-0 top-24 z-30 rounded-t-3xl bg-[#0D0A18]/95 backdrop-blur-xl border-t border-white/15 flex flex-col p-4 animate-in slide-in-from-bottom-6 duration-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black flex items-center gap-1.5">
                <MessageCircle size={15} className="text-violet-400" />
                Live Comments ({b.comments.length})
              </h3>
              <button
                onClick={() => setSheet('none')}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            {drop.poll && (
              <div className="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2 mb-3">
                <p className="font-bold text-xs">{drop.poll.question}</p>
                {drop.poll.options.map((o, i) => {
                  const n = b.votes.filter((v: any) => v.option_index === i).length;
                  const pct = b.votes.length ? Math.round((n / b.votes.length) * 100) : 0;
                  return (
                    <button
                      key={i}
                      disabled={expired}
                      onClick={() => run(() => vote(id, i))}
                      className={`relative w-full text-left text-xs rounded-lg overflow-hidden border ${
                        myVote === i ? 'border-violet-400' : 'border-white/15'
                      }`}
                    >
                      <span className="absolute inset-y-0 left-0 bg-violet-500/35" style={{ width: `${pct}%` }} />
                      <span className="relative flex justify-between p-2">
                        <span>{o}</span>
                        <span>{pct}%</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {b.comments.length === 0 ? (
                <p className="text-xs text-white/60 text-center py-8">No comments yet — say hi!</p>
              ) : (
                b.comments.map((c: any) => (
                  <div key={c.id} className="text-xs flex gap-2">
                    <button
                      type="button"
                      onClick={() => openUserProfile(c.profile_id)}
                      className="font-bold text-violet-300 hover:underline shrink-0"
                    >
                      @{profiles[c.profile_id]?.username || 'user'}
                    </button>
                    <span className="text-white/90">{c.content}</span>
                  </div>
                ))
              )}
            </div>

            {!expired && (
              <form
                className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim()) return;
                  const t = text;
                  setText('');
                  run(() => comment(id, t), 'Comment posted');
                }}
              >
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={500}
                  placeholder="Write a comment…"
                  className="flex-1 h-10 rounded-full bg-white/10 border border-white/15 px-4 text-xs text-white placeholder:text-white/55 outline-none"
                />
                <button
                  type="submit"
                  className="px-4 h-10 rounded-full bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shrink-0"
                >
                  Send
                </button>
              </form>
            )}
          </div>
        )}

        {/* SHEET 3: TEMPORARY BY DESIGN / EXPIRY COUNTDOWN (Screen 6) */}
        {sheet === 'expiry' && (
          <div className="absolute inset-0 z-30 bg-[#080612]/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center space-y-6 animate-in fade-in duration-200">
            <button
              onClick={() => setSheet('none')}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
            >
              <X size={18} />
            </button>

            <div className="w-16 h-16 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
              <Clock size={30} className="text-violet-300" />
            </div>

            <div className="space-y-2">
              <p className="text-sm text-white/75 font-medium">Drop expires in</p>
              <div className="flex items-center justify-center gap-3 font-mono">
                {[
                  { val: hms.h, label: 'hours' },
                  { val: hms.m, label: 'minutes' },
                  { val: hms.s, label: 'seconds' },
                ].map((unit, idx) => (
                  <div key={unit.label} className="flex items-center gap-3">
                    <div>
                      <p className="text-3xl font-black">{unit.val}</p>
                      <p className="text-[10px] text-white/60">{unit.label}</p>
                    </div>
                    {idx < 2 && <span className="text-2xl font-bold text-white/40 pb-4">:</span>}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 border border-white/15 px-5 py-3 text-xs text-white/85 max-w-xs">
              Each Drop lasts 24 hours. Save it to your private memories before it disappears.
            </div>

            <button
              onClick={() => {
                run(() => saveMemory(id), 'Saved to Memories');
                setSheet('none');
              }}
              className="w-full max-w-xs py-3 rounded-full bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm"
            >
              Save to Memories
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DropDetail;
