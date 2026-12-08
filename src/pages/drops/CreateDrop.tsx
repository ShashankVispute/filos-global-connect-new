import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  X, Music, Type, Smile, BarChart3, MapPin, Mic, Square, CalendarDays,
  ImagePlus, Loader2, Users, CircleDot, Globe, Lock, UserPlus,
  SwitchCamera, RotateCcw, Radio, Video, Camera, ArrowRight,
  PenTool, Undo2, Trash2, Sparkles, Play, Pause,
} from 'lucide-react';
import { toast } from 'sonner';
import MusicSearchPicker from '@/components/common/MusicSearchPicker';
import {
  STORY_COLORS,
  STORY_FONTS,
  StoryFontKey,
  StoryOverlays,
  StoryTextBg,
  StoryTextOverlay,
  getStoryFontClass,
  getStoryTextStyles,
} from '@/components/home/storyOverlays';
import {
  createDrop, uploadDropMedia, kindFromFile, getPosition,
  DROP_CATEGORIES, CHALLENGES, Sticker, Visibility, Contribute,
} from '@/services/dropsApi';

const STICKERS = ['🔥', '🎉', '💛', '😍', '🎶', '✨', '📍', 'LIVE!', 'VIBES', '🏆'];
type Panel = null | 'music' | 'text' | 'styledText' | 'draw' | 'stickers' | 'poll' | 'event' | 'location';
const DROP_BRUSH_SIZES = [3, 6, 12];
const formatDropSec = (s: number) => `0:${String(Math.max(0, Math.floor(s))).padStart(2, '0')}`;
type CaptureMode = 'drop' | 'video' | 'live' | 'text';

const VIS: { key: Visibility; label: string; sub: string; icon: any }[] = [
  { key: 'friends', label: 'Friends', sub: 'Only your friends', icon: Users },
  { key: 'circle', label: 'Circle', sub: 'People you add to the Drop', icon: CircleDot },
  { key: 'nearby', label: 'Nearby', sub: 'People around you', icon: MapPin },
  { key: 'public', label: 'Public', sub: 'Anyone can discover', icon: Globe },
];
const CON: { key: Contribute; label: string; icon: any }[] = [
  { key: 'only_me', label: 'Only me', icon: Lock },
  { key: 'invited', label: 'Invited people (members)', icon: UserPlus },
  { key: 'friends', label: 'Friends who joined', icon: Users },
  { key: 'anyone', label: 'Anyone who can see it', icon: Globe },
];

const CreateDrop = () => {
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRecRef = useRef<MediaRecorder | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);

  const [step, setStep] = useState<1 | 2>(1);
  const [mode, setMode] = useState<CaptureMode>('drop');
  const [facing, setFacing] = useState<'user' | 'environment'>('environment');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [recordingVideo, setRecordingVideo] = useState(false);
  const [videoSeconds, setVideoSeconds] = useState(0);

  const [panel, setPanel] = useState<Panel>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('events');
  const [music, setMusic] = useState<{
    title: string;
    artist: string;
    coverUrl?: string;
    previewUrl?: string;
    startSeconds: number;
    durationSeconds: 15 | 30;
  }>({ title: '', artist: '', startSeconds: 0, durationSeconds: 15 });
  const [searchingDropSong, setSearchingDropSong] = useState(false);
  const [dropMusicPlaying, setDropMusicPlaying] = useState(false);
  const dropMusicAudioRef = useRef<HTMLAudioElement | null>(null);

  // Story-grade Draw + Styled Text + Location Search
  const dropStageRef = useRef<HTMLDivElement>(null);
  const dropDrawCanvasRef = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<{ color: string; size: number; points: { x: number; y: number }[] }[]>([]);
  const [brushColor, setBrushColor] = useState('#ffffff');
  const [brushSize, setBrushSize] = useState(6);
  const isDrawingRef = useRef(false);

  const [textOverlays, setTextOverlays] = useState<StoryTextOverlay[]>([]);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [draftFont, setDraftFont] = useState<StoryFontKey>('classic');
  const [draftColor, setDraftColor] = useState('#ffffff');
  const [draftBg, setDraftBg] = useState<StoryTextBg>('none');
  const [draftSize, setDraftSize] = useState(26);
  const [draftAlign, setDraftAlign] = useState<'left' | 'center' | 'right'>('center');
  const draggingItemRef = useRef<{ kind: 'text' | 'sticker' | 'loc' | 'music' | 'poll' | 'event'; id?: string; idx?: number; moved: boolean } | null>(null);

  const [locResults, setLocResults] = useState<string[]>([]);
  const [searchingLoc, setSearchingLoc] = useState(false);
  const [locPos, setLocPos] = useState({ x: 35, y: 24 });
  const [musicPos, setMusicPos] = useState({ x: 35, y: 32 });
  const [pollPos, setPollPos] = useState({ x: 50, y: 62 });
  const [eventPos, setEventPos] = useState({ x: 35, y: 40 });
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [poll, setPoll] = useState({ question: '', options: ['', ''] });
  const [event, setEvent] = useState({ name: '', date: '', venue: '' });
  const [loc, setLoc] = useState<{ name: string; lat?: number; lng?: number }>({ name: '' });
  const [voice, setVoice] = useState<Blob | null>(null);
  const [recording, setRecording] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [contribute, setContribute] = useState<Contribute>('anyone');
  const [busy, setBusy] = useState(false);
  const [params] = useSearchParams();
  const [challenge, setChallenge] = useState<string>(
    CHALLENGES.some((c) => c.tag === params.get('challenge')) ? params.get('challenge')! : ''
  );

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraReady(false);
  }, []);

  useEffect(() => {
    return () => {
      if (dropMusicAudioRef.current) {
        dropMusicAudioRef.current.pause();
        dropMusicAudioRef.current = null;
      }
    };
  }, []);

  // Auto-suggest location after 3+ characters
  useEffect(() => {
    if (panel !== 'location' || loc.name.trim().length < 3) {
      setLocResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingLoc(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(loc.name.trim())}&limit=6`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error('Location search failed');
        const data = await res.json();
        const places = (data || [])
          .map((x: any) => String(x.display_name || '').split(',').slice(0, 2).join(', ').trim())
          .filter(Boolean);
        setLocResults(Array.from(new Set(places)) as string[]);
      } catch (err: any) {
        if (err?.name !== 'AbortError') setLocResults([]);
      } finally {
        if (!controller.signal.aborted) setSearchingLoc(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [panel, loc.name]);

  useEffect(() => {
    const canvas = dropDrawCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width && rect.height && (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height))) {
      canvas.width = Math.round(rect.width);
      canvas.height = Math.round(rect.height);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of strokes) {
      if (!s.points.length) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(s.points[0].x * canvas.width, s.points[0].y * canvas.height);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x * canvas.width, s.points[i].y * canvas.height);
      }
      if (s.points.length === 1) ctx.lineTo(s.points[0].x * canvas.width + 0.1, s.points[0].y * canvas.height + 0.1);
      ctx.stroke();
    }
  }, [strokes, panel, step]);

  const startCamera = useCallback(async (face: 'user' | 'environment') => {
    stopCamera();
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera not supported on this device/browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: face } },
        audio: mode === 'video',
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraReady(true);
    } catch {
      // Fallback to any available camera if ideal facingMode fails
      try {
        const fallback = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        streamRef.current = fallback;
        if (videoRef.current) {
          videoRef.current.srcObject = fallback;
        }
        setCameraReady(true);
      } catch {
        setCameraError('Camera permission denied or no camera found. You can still upload media or post a text Drop.');
      }
    }
  }, [mode, stopCamera]);

  // Open device camera automatically in step 1 when no captured preview & not in text mode
  useEffect(() => {
    if (step !== 1 || preview || mode === 'text') {
      stopCamera();
      return;
    }
    if (mode === 'live') {
      stopCamera();
      nav('/live/new');
      return;
    }
    startCamera(facing);
    return () => {
      stopCamera();
    };
  }, [step, preview, mode, facing, startCamera, stopCamera, nav]);

  // Video recording timer
  useEffect(() => {
    if (!recordingVideo) {
      setVideoSeconds(0);
      return;
    }
    const timer = setInterval(() => setVideoSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [recordingVideo]);

  const snapPhoto = () => {
    const video = videoRef.current;
    if (!video || !cameraReady) {
      toast.error('Camera is not ready yet');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1080;
    canvas.height = video.videoHeight || 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facing === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const captured = new File([blob], `drop-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setFile(captured);
      setPreview(URL.createObjectURL(captured));
      stopCamera();
    }, 'image/jpeg', 0.92);
  };

  const toggleVideoRecord = () => {
    if (recordingVideo) {
      videoRecRef.current?.stop();
      setRecordingVideo(false);
      return;
    }
    const stream = streamRef.current;
    if (!stream) {
      toast.error('Camera is not ready yet');
      return;
    }
    try {
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const recorded = new File([blob], `drop-${Date.now()}.webm`, { type: 'video/webm' });
        setFile(recorded);
        setPreview(URL.createObjectURL(recorded));
        stopCamera();
      };
      rec.start();
      videoRecRef.current = rec;
      setRecordingVideo(true);
    } catch {
      toast.error('Video recording is not supported in this browser');
    }
  };

  const retake = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
  };

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) return toast.error('File must be under 50MB');
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const toggleRecord = async () => {
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        setVoice(new Blob(chunks, { type: 'audio/webm' }));
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch {
      toast.error('Microphone permission denied');
    }
  };

  const useGps = async () => {
    const p = await getPosition();
    if (!p) return toast.error('Could not get your location');
    setLoc((l) => ({ ...l, ...p, name: l.name || 'Current location' }));
  };

  const publish = async () => {
    if (!title.trim()) {
      setStep(1);
      return toast.error('Give your Drop a title');
    }
    setBusy(true);
    try {
      let mediaUrl: string | undefined;
      let kind = 'text';
      if (file) {
        mediaUrl = await uploadDropMedia(file, file.name.split('.').pop() || 'bin');
        kind = kindFromFile(file);
      }
      const cleanPoll =
        poll.question.trim() && poll.options.filter((o) => o.trim()).length >= 2
          ? { question: poll.question.trim(), options: poll.options.map((o) => o.trim()).filter(Boolean) }
          : null;
      const drawingDataUrl = strokes.length > 0 && dropDrawCanvasRef.current ? dropDrawCanvasRef.current.toDataURL('image/png') : null;
      const hasOverlays = textOverlays.length > 0 || !!drawingDataUrl || !!loc.name || !!music.title || !!cleanPoll || !!event.name;
      const overlays: StoryOverlays | null = hasOverlays
        ? {
            texts: textOverlays.length ? textOverlays : undefined,
            location: loc.name || undefined,
            locationPos: loc.name ? locPos : undefined,
            musicPos: music.title ? musicPos : undefined,
            pollPos: cleanPoll ? pollPos : undefined,
            eventPos: event.name ? eventPos : undefined,
            drawingDataUrl: drawingDataUrl || undefined,
          }
        : null;

      const drop = await createDrop(
        {
          title: title.trim().slice(0, 80),
          caption: caption.trim() || null,
          category,
          visibility,
          contribute,
          cover_url: kind === 'photo' ? mediaUrl ?? null : null,
          location_name: loc.name || null,
          lat: loc.lat ?? null,
          lng: loc.lng ?? null,
          music_title: music.title || null,
          music_artist: music.artist || null,
          music_cover: music.coverUrl || null,
          music_preview_url: music.previewUrl || null,
          music_start_seconds: music.title ? music.startSeconds : 0,
          music_duration_seconds: music.title ? music.durationSeconds : 15,
          overlays,
          stickers,
          poll: cleanPoll,
          challenge: challenge || null,
          event_info: event.name || event.date || event.venue ? event : null,
        } as any,
        mediaUrl || caption.trim()
          ? { kind, media_url: mediaUrl, text_content: caption.trim() || undefined }
          : undefined
      );
      if (voice) {
        const url = await uploadDropMedia(voice, 'webm');
        const { addContribution } = await import('@/services/dropsApi');
        await addContribution(drop.id, { kind: 'voice', media_url: url });
      }
      toast.success('Dropped! 🔥');
      nav(`/drops/${drop.id}`, { replace: true });
    } catch (e: any) {
      toast.error(e.message || 'Could not publish Drop');
    } finally {
      setBusy(false);
    }
  };

  if (step === 2) {
    return (
      <div className="min-h-screen bg-background text-foreground p-5 max-w-md mx-auto">
        <button onClick={() => setStep(1)} className="mb-4 text-sm text-muted-foreground">
          ← Back
        </button>
        <h2 className="font-bold mb-2">Who can see this Drop?</h2>
        <div className="rounded-2xl bg-card border border-border divide-y divide-border mb-6">
          {VIS.map((v) => (
            <button
              key={v.key}
              onClick={() => setVisibility(v.key)}
              className={`w-full flex items-center gap-3 p-3 text-left ${
                visibility === v.key ? 'bg-primary/15' : ''
              }`}
            >
              <v.icon size={18} className="text-primary" />
              <div className="flex-1">
                <p className="text-sm font-semibold">{v.label}</p>
                <p className="text-xs text-muted-foreground">{v.sub}</p>
              </div>
              {visibility === v.key && <span className="w-2.5 h-2.5 rounded-full bg-primary" />}
            </button>
          ))}
        </div>
        <h2 className="font-bold mb-2">Join a challenge (optional)</h2>
        <div className="flex flex-wrap gap-2 mb-6">
          {CHALLENGES.map((c) => (
            <button
              key={c.tag}
              onClick={() => setChallenge(challenge === c.tag ? '' : c.tag)}
              className={`px-3 py-1.5 rounded-full text-sm border ${
                challenge === c.tag ? 'bg-primary text-primary-foreground border-primary' : 'border-border'
              }`}
            >
              {c.emoji} {c.title}
            </button>
          ))}
        </div>
        <h2 className="font-bold mb-2">Who can contribute?</h2>
        <div className="rounded-2xl bg-card border border-border divide-y divide-border mb-8">
          {CON.map((c) => (
            <button
              key={c.key}
              onClick={() => setContribute(c.key)}
              className={`w-full flex items-center gap-3 p-3 text-left text-sm ${
                contribute === c.key ? 'bg-primary/15' : ''
              }`}
            >
              <c.icon size={16} className="text-primary" />
              <span className="flex-1">{c.label}</span>
              {contribute === c.key && <span className="w-2.5 h-2.5 rounded-full bg-primary" />}
            </button>
          ))}
        </div>
        <button
          onClick={publish}
          disabled={busy}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {busy && <Loader2 size={16} className="animate-spin" />}
          {busy ? 'Dropping…' : 'Drop it'}
        </button>
      </div>
    );
  }

  const tool = (p: Panel, Icon: any, label: string, active?: boolean) => (
    <button
      onClick={() => setPanel(panel === p ? null : p)}
      aria-label={label}
      className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur ${
        active || panel === p ? 'bg-primary text-primary-foreground' : 'bg-black/40 text-white'
      }`}
    >
      <Icon size={18} />
    </button>
  );
  const input = 'w-full p-2.5 rounded-xl bg-white/10 text-white placeholder:text-white/50 text-sm border border-white/15 outline-none focus:border-white/40';

  return (
    <div
      className="fixed inset-0 bg-black text-white select-none overflow-hidden"
      onPointerMove={(e) => {
        const drag = draggingItemRef.current;
        const stage = dropStageRef.current;
        if (!drag || !stage) return;
        const rect = stage.getBoundingClientRect();
        const nx = Math.min(90, Math.max(10, ((e.clientX - rect.left) / rect.width) * 100));
        const ny = Math.min(85, Math.max(12, ((e.clientY - rect.top) / rect.height) * 100));
        drag.moved = true;
        if (drag.kind === 'text' && drag.id) {
          setTextOverlays((prev) => prev.map((t) => (t.id === drag.id ? { ...t, x: nx, y: ny } : t)));
        } else if (drag.kind === 'sticker' && drag.idx !== undefined) {
          setStickers((prev) => prev.map((s, j) => (j === drag.idx ? { ...s, x: nx, y: ny } : s)));
        } else if (drag.kind === 'loc') {
          setLocPos({ x: nx, y: ny });
        } else if (drag.kind === 'music') {
          setMusicPos({ x: nx, y: ny });
        } else if (drag.kind === 'poll') {
          setPollPos({ x: nx, y: ny });
        } else if (drag.kind === 'event') {
          setEventPos({ x: nx, y: ny });
        }
      }}
      onPointerUp={() => { draggingItemRef.current = null; }}
    >
      {/* Live Camera Feed OR Captured Preview OR Text Gradient */}
      {preview ? (
        file?.type.startsWith('video') ? (
          <video
            src={preview}
            className="absolute inset-0 w-full h-full object-cover"
            autoPlay
            loop
            muted
            playsInline
          />
        ) : (
          <img src={preview} className="absolute inset-0 w-full h-full object-cover" alt="Drop preview" />
        )
      ) : mode === 'text' ? (
        <div className="absolute inset-0 bg-gradient-to-br from-violet-700 via-fuchsia-600 to-orange-500" />
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover ${
            facing === 'user' ? '-scale-x-100' : ''
          }`}
        />
      )}

      {/* Subtle readability gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/80 pointer-events-none" />

      {/* Camera unavailable / permission fallback banner */}
      {!preview && mode !== 'text' && cameraError && (
        <div className="absolute inset-x-4 top-20 z-20 max-w-md mx-auto rounded-2xl bg-black/75 border border-white/20 backdrop-blur-md p-4 text-center space-y-2.5">
          <p className="text-xs text-white/85">{cameraError}</p>
          <div className="flex justify-center gap-2">
            <button
              onClick={() => startCamera(facing)}
              className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-bold"
            >
              Retry Camera
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="px-3.5 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold"
            >
              Upload Media
            </button>
          </div>
        </div>
      )}

      <div ref={dropStageRef} className="relative z-10 flex flex-col h-full max-w-md mx-auto p-4">
        {/* Movable Overlays Layer inside the centered 9:16 stage */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {stickers.map((s, i) => (
            <div
              key={i}
              onPointerDown={(e) => {
                e.stopPropagation();
                draggingItemRef.current = { kind: 'sticker', idx: i, moved: false };
              }}
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 group cursor-grab active:cursor-grabbing touch-none"
            >
              <span className="text-3xl font-black drop-shadow-lg block">{s.text}</span>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setStickers(stickers.filter((_, j) => j !== i)); }}
                className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-black/75 text-white text-[10px] flex items-center justify-center opacity-80 hover:opacity-100"
                aria-label="Remove sticker"
              >
                ×
              </button>
            </div>
          ))}

          {textOverlays.map((item) => (
            <div
              key={item.id}
              onPointerDown={(e) => {
                e.stopPropagation();
                draggingItemRef.current = { kind: 'text', id: item.id, moved: false };
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (draggingItemRef.current?.moved) return;
                setEditingTextId(item.id);
                setDraftText(item.text);
                setDraftFont(item.font);
                setDraftColor(item.color);
                setDraftBg(item.bg);
                setDraftSize(item.size);
                setDraftAlign(item.align || 'center');
                setPanel('styledText');
              }}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 max-w-[85%] break-words whitespace-pre-wrap cursor-grab active:cursor-grabbing touch-none ${
                item.align === 'left' ? 'text-left' : item.align === 'right' ? 'text-right' : 'text-center'
              } ${getStoryFontClass(item.font)}`}
              style={{ left: `${item.x}%`, top: `${item.y}%`, ...getStoryTextStyles(item) }}
            >
              {item.text}
            </div>
          ))}

          {loc.name && (
            <button
              type="button"
              onPointerDown={(e) => { e.stopPropagation(); draggingItemRef.current = { kind: 'loc', moved: false }; }}
              onClick={(e) => { e.stopPropagation(); if (!draggingItemRef.current?.moved) setPanel('location'); }}
              style={{ left: `${locPos.x}%`, top: `${locPos.y}%` }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/45 backdrop-blur-md border border-white/20 text-white shadow-lg text-xs font-bold cursor-grab active:cursor-grabbing touch-none"
            >
              <MapPin size={13} className="text-fuchsia-400 shrink-0" />
              <span>{loc.name}</span>
            </button>
          )}

          {music.title && (
            <button
              type="button"
              onPointerDown={(e) => { e.stopPropagation(); draggingItemRef.current = { kind: 'music', moved: false }; }}
              onClick={(e) => { e.stopPropagation(); if (!draggingItemRef.current?.moved) setPanel('music'); }}
              style={{ left: `${musicPos.x}%`, top: `${musicPos.y}%` }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-white shadow-lg text-xs font-semibold cursor-grab active:cursor-grabbing touch-none max-w-[80%]"
            >
              {music.coverUrl ? <img src={music.coverUrl} alt="" className="w-4 h-4 rounded-full object-cover shrink-0" /> : <Music size={12} />}
              <span className="truncate">{music.title}{music.artist ? ` · ${music.artist}` : ''}</span>
            </button>
          )}

          {event.name && (
            <button
              type="button"
              onPointerDown={(e) => { e.stopPropagation(); draggingItemRef.current = { kind: 'event', moved: false }; }}
              onClick={(e) => { e.stopPropagation(); if (!draggingItemRef.current?.moved) setPanel('event'); }}
              style={{ left: `${eventPos.x}%`, top: `${eventPos.y}%` }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/45 backdrop-blur-md border border-white/20 text-white shadow-lg text-xs font-bold cursor-grab active:cursor-grabbing touch-none"
            >
              <CalendarDays size={13} className="text-fuchsia-400 shrink-0" />
              <span>{event.name}</span>
            </button>
          )}

          {poll.question.trim() && (
            <div
              onPointerDown={(e) => { e.stopPropagation(); draggingItemRef.current = { kind: 'poll', moved: false }; }}
              onClick={(e) => { e.stopPropagation(); if (!draggingItemRef.current?.moved) setPanel('poll'); }}
              style={{ left: `${pollPos.x}%`, top: `${pollPos.y}%` }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-56 rounded-2xl bg-black/45 backdrop-blur-md border border-white/20 p-3 shadow-xl cursor-grab active:cursor-grabbing touch-none text-left space-y-1.5"
            >
              <p className="text-xs font-bold text-white leading-snug">{poll.question}</p>
              {poll.options.filter((o) => o.trim()).map((opt, idx) => (
                <div key={idx} className="px-2.5 py-1 rounded-lg bg-white/15 text-[11px] text-white/90 truncate">
                  {opt}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Draw Canvas Layer */}
        <canvas
          ref={dropDrawCanvasRef}
          onPointerDown={(e) => {
            if (panel !== 'draw') return;
            e.currentTarget.setPointerCapture(e.pointerId);
            isDrawingRef.current = true;
            const r = e.currentTarget.getBoundingClientRect();
            const pt = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
            setStrokes((prev) => [...prev, { color: brushColor, size: brushSize, points: [pt] }]);
          }}
          onPointerMove={(e) => {
            if (!isDrawingRef.current || panel !== 'draw') return;
            const r = e.currentTarget.getBoundingClientRect();
            const pt = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
            setStrokes((prev) => {
              if (!prev.length) return prev;
              const last = prev[prev.length - 1];
              return [...prev.slice(0, -1), { ...last, points: [...last.points, pt] }];
            });
          }}
          onPointerUp={() => { isDrawingRef.current = false; }}
          onPointerCancel={() => { isDrawingRef.current = false; }}
          className={`absolute inset-0 w-full h-full ${panel === 'draw' ? 'z-30 cursor-crosshair touch-none' : 'z-[9] pointer-events-none'}`}
        />
        {/* Top Bar */}
        <div className="flex justify-between items-center gap-2">
          <button
            onClick={() => {
              stopCamera();
              nav(-1);
            }}
            className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center"
            aria-label="Close"
          >
            <X size={20} />
          </button>

          <div className="flex items-center gap-2">
            {recordingVideo && (
              <span className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-bold animate-pulse">
                REC 00:{String(videoSeconds).padStart(2, '0')}
              </span>
            )}
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-full px-3 py-1.5 text-xs bg-black/45 backdrop-blur-sm text-white capitalize border border-white/15"
            >
              {DROP_CATEGORIES.map((c) => (
                <option key={c} value={c} className="text-foreground">
                  {c}
                </option>
              ))}
            </select>
            {!preview && mode !== 'text' && (
              <button
                onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
                className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center"
                aria-label="Flip camera"
              >
                <SwitchCamera size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Title */}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="College Fest LIVE! ✨"
          maxLength={80}
          className="mt-14 bg-transparent text-3xl font-black text-white placeholder:text-white/60 outline-none drop-shadow"
        />
        {voice && <audio src={URL.createObjectURL(voice)} controls className="mt-2 h-8" />}

        {/* Right Side Creative Tools (hidden while an edit panel is open so nothing overlaps) */}
        {!panel && (
          <div className="absolute right-4 top-20 z-25 flex flex-col gap-2.5">
            {tool('styledText', Sparkles, 'Text Overlay', textOverlays.length > 0)}
            {tool('draw', PenTool, 'Draw', strokes.length > 0)}
            {tool('music', Music, 'Music', !!music.title)}
            {tool('text', Type, 'Caption', !!caption)}
            {tool('stickers', Smile, 'Stickers', stickers.length > 0)}
            {tool('poll', BarChart3, 'Poll', !!poll.question)}
            {tool('location', MapPin, 'Location', !!loc.name)}
            {tool('event', CalendarDays, 'Event', !!event.name)}
            <button
              onClick={toggleRecord}
              aria-label="Voice note"
              className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur ${
                recording
                  ? 'bg-destructive animate-pulse'
                  : voice
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-black/40 text-white'
              }`}
            >
              {recording ? <Square size={16} /> : <Mic size={18} />}
            </button>
          </div>
        )}

        {/* Bottom Controls */}
        <div className="mt-auto space-y-3 relative z-30">
          {panel && (
            <div className="rounded-2xl bg-black/65 backdrop-blur-xl border border-white/15 text-white p-3.5 space-y-2.5 shadow-2xl">
              {panel === 'draw' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Draw on Drop</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setStrokes((p) => p.slice(0, -1))}
                        disabled={strokes.length === 0}
                        className="px-2.5 py-1 rounded-lg bg-muted text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
                      >
                        <Undo2 size={12} /> Undo
                      </button>
                      <button
                        type="button"
                        onClick={() => setStrokes([])}
                        disabled={strokes.length === 0}
                        className="px-2.5 py-1 rounded-lg bg-muted text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
                      >
                        <Trash2 size={12} /> Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setPanel(null)}
                        className="px-3 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-bold"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {STORY_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setBrushColor(c)}
                          className={`w-5 h-5 rounded-full border-2 ${brushColor === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {DROP_BRUSH_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setBrushSize(sz)}
                          className={`w-6 h-6 rounded-full flex items-center justify-center ${brushSize === sz ? 'bg-primary/20 ring-1 ring-primary' : 'bg-muted'}`}
                        >
                          <span className="rounded-full bg-foreground block" style={{ width: `${sz + 3}px`, height: `${sz + 3}px` }} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {panel === 'styledText' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDraftBg((b) => (b === 'none' ? 'solid' : b === 'solid' ? 'frosted' : 'none'))}
                        className="px-2.5 py-1 rounded-lg bg-muted text-xs font-semibold"
                      >
                        Bg: {draftBg}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraftAlign((a) => (a === 'center' ? 'left' : a === 'left' ? 'right' : 'center'))}
                        className="px-2.5 py-1 rounded-lg bg-muted text-xs font-semibold capitalize"
                      >
                        {draftAlign}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {editingTextId && (
                        <button
                          type="button"
                          onClick={() => {
                            setTextOverlays((p) => p.filter((t) => t.id !== editingTextId));
                            setEditingTextId(null);
                            setPanel(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-destructive/15 text-destructive text-xs font-semibold"
                        >
                          Delete
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = draftText.trim();
                          if (trimmed) {
                            if (editingTextId) {
                              setTextOverlays((p) => p.map((t) => t.id === editingTextId ? { ...t, text: trimmed, font: draftFont, color: draftColor, bg: draftBg, size: draftSize, align: draftAlign } : t));
                            } else {
                              setTextOverlays((p) => [...p, { id: `${Date.now()}`, text: trimmed, font: draftFont, color: draftColor, bg: draftBg, size: draftSize, align: draftAlign, x: 50, y: 45 }]);
                            }
                          }
                          setEditingTextId(null);
                          setDraftText('');
                          setPanel(null);
                        }}
                        className="px-3 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-bold"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                  <input
                    className={input}
                    placeholder="Add styled text sticker..."
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                  />
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">Size</span>
                    <input type="range" min={16} max={44} value={draftSize} onChange={(e) => setDraftSize(Number(e.target.value))} className="flex-1 accent-primary" />
                    <span className="text-[11px] font-mono w-8 text-right">{draftSize}px</span>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                    {STORY_FONTS.map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setDraftFont(f.key)}
                        className={`px-2.5 py-1 rounded-full text-xs shrink-0 ${f.className} ${draftFont === f.key ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {STORY_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setDraftColor(c)}
                        className={`w-5 h-5 rounded-full border-2 ${draftColor === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {panel === 'music' && (
                music.title && !searchingDropSong ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      {music.coverUrl && <img src={music.coverUrl} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold truncate">{music.title}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{music.artist}</p>
                      </div>
                      {music.previewUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            if (dropMusicPlaying && dropMusicAudioRef.current) {
                              dropMusicAudioRef.current.pause();
                              setDropMusicPlaying(false);
                              return;
                            }
                            if (dropMusicAudioRef.current) dropMusicAudioRef.current.pause();
                            const a = new Audio(music.previewUrl);
                            a.volume = 0.7;
                            a.onloadedmetadata = () => { a.currentTime = music.startSeconds; };
                            a.ontimeupdate = () => { if (a.currentTime >= music.startSeconds + music.durationSeconds) a.currentTime = music.startSeconds; };
                            a.play().then(() => setDropMusicPlaying(true)).catch(() => {});
                            dropMusicAudioRef.current = a;
                          }}
                          className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0"
                        >
                          {dropMusicPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {([15, 30] as const).map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setMusic((m) => ({ ...m, durationSeconds: sec, startSeconds: sec === 30 ? 0 : Math.min(m.startSeconds, 15) }))}
                          className={`py-1.5 rounded-lg text-xs font-semibold ${music.durationSeconds === sec ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
                        >
                          {sec} seconds
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-muted-foreground">
                        <span>Start from</span>
                        <span className="font-mono">{formatDropSec(music.startSeconds)} → {formatDropSec(music.startSeconds + music.durationSeconds)}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={30 - music.durationSeconds}
                        value={music.startSeconds}
                        disabled={music.durationSeconds === 30}
                        onChange={(e) => setMusic((m) => ({ ...m, startSeconds: Number(e.target.value) }))}
                        className="w-full accent-primary disabled:opacity-40"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setSearchingDropSong(true)} className="flex-1 py-1.5 rounded-lg bg-muted text-xs font-semibold">Change song</button>
                      <button type="button" onClick={() => { setMusic({ title: '', artist: '', startSeconds: 0, durationSeconds: 15 }); setPanel(null); }} className="px-3 py-1.5 rounded-lg text-destructive text-xs font-semibold">Remove</button>
                    </div>
                  </div>
                ) : (
                  <MusicSearchPicker
                    selectedTitle={music.title}
                    selectedArtist={music.artist}
                    onSelect={(track) => {
                      setMusic({ title: track.title, artist: track.artist, coverUrl: track.coverUrl, previewUrl: track.previewUrl, startSeconds: 0, durationSeconds: 15 });
                      setSearchingDropSong(false);
                    }}
                    onClear={() => {
                      setMusic({ title: '', artist: '', startSeconds: 0, durationSeconds: 15 });
                      setSearchingDropSong(false);
                      setPanel(null);
                    }}
                    maxHeightClass="max-h-56"
                  />
                )
              )}
              {panel === 'text' && (
                <textarea
                  className={input}
                  rows={3}
                  maxLength={500}
                  placeholder="Say something…"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                />
              )}
              {panel === 'stickers' && (
                <div className="flex flex-wrap gap-2">
                  {STICKERS.map((s) => (
                    <button
                      key={s}
                      onClick={() =>
                        setStickers([
                          ...stickers,
                          { text: s, x: 15 + Math.random() * 55, y: 25 + Math.random() * 35 },
                        ])
                      }
                      className="px-3 py-1.5 rounded-full bg-muted text-lg"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {panel === 'poll' && (
                <>
                  <input
                    className={input}
                    placeholder="Ask a question"
                    value={poll.question}
                    onChange={(e) => setPoll({ ...poll, question: e.target.value })}
                  />
                  {poll.options.map((o, i) => (
                    <input
                      key={i}
                      className={input}
                      placeholder={`Option ${i + 1}`}
                      value={o}
                      onChange={(e) =>
                        setPoll({
                          ...poll,
                          options: poll.options.map((x, j) => (j === i ? e.target.value : x)),
                        })
                      }
                    />
                  ))}
                  {poll.options.length < 4 && (
                    <button
                      className="text-xs text-primary"
                      onClick={() => setPoll({ ...poll, options: [...poll.options, ''] })}
                    >
                      + Add option
                    </button>
                  )}
                </>
              )}
              {panel === 'location' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Location</span>
                    <button type="button" onClick={() => setPanel(null)} className="text-xs font-semibold text-primary">Done</button>
                  </div>
                  <input
                    className={input}
                    placeholder="Type 3+ letters to see location suggestions..."
                    value={loc.name}
                    onChange={(e) => setLoc({ ...loc, name: e.target.value })}
                  />
                  {searchingLoc && <p className="text-[11px] text-muted-foreground">Searching places...</p>}
                  {locResults.length > 0 && (
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {locResults.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => { setLoc({ ...loc, name: p }); setLocResults([]); setPanel(null); }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-muted text-xs flex items-center gap-1.5"
                        >
                          <MapPin size={12} className="text-primary shrink-0" />
                          <span className="truncate">{p}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={useGps} className="text-xs text-primary font-medium">
                      {loc.lat ? '✓ GPS attached' : 'Use my current location'}
                    </button>
                    {loc.name && (
                      <button type="button" onClick={() => { setLoc({ name: '' }); setPanel(null); }} className="text-xs text-destructive">
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              )}
              {panel === 'event' && (
                <>
                  <input
                    className={input}
                    placeholder="Event name"
                    value={event.name}
                    onChange={(e) => setEvent({ ...event, name: e.target.value })}
                  />
                  <input
                    type="datetime-local"
                    className={input}
                    value={event.date}
                    onChange={(e) => setEvent({ ...event, date: e.target.value })}
                  />
                  <input
                    className={input}
                    placeholder="Venue"
                    value={event.venue}
                    onChange={(e) => setEvent({ ...event, venue: e.target.value })}
                  />
                </>
              )}
            </div>
          )}

          {/* Shutter / Capture / Next Controls */}
          <div className="flex items-center justify-between">
            {preview ? (
              <button
                onClick={retake}
                className="w-12 h-12 rounded-xl bg-black/50 backdrop-blur-sm flex items-center justify-center"
                aria-label="Retake"
                title="Retake with camera"
              >
                <RotateCcw size={20} />
              </button>
            ) : (
              <button
                onClick={() => fileRef.current?.click()}
                className="w-12 h-12 rounded-xl bg-black/50 backdrop-blur-sm flex items-center justify-center"
                aria-label="Pick media"
              >
                <ImagePlus size={20} />
              </button>
            )}

            {/* Center Action: Capture Photo / Record Video / Next */}
            {preview || mode === 'text' ? (
              <button
                onClick={() => (title.trim() ? setStep(2) : toast.error('Give your Drop a title'))}
                className="px-7 h-14 rounded-full bg-primary text-primary-foreground font-extrabold flex items-center gap-2 shadow-lg hover:scale-105 transition-transform"
              >
                <span>Next</span>
                <ArrowRight size={18} />
              </button>
            ) : mode === 'video' ? (
              <button
                onClick={toggleVideoRecord}
                aria-label={recordingVideo ? 'Stop recording' : 'Record video'}
                className={`w-20 h-20 rounded-full border-4 border-white flex items-center justify-center transition-all ${
                  recordingVideo ? 'bg-red-600 scale-95' : 'bg-red-500/80 hover:scale-105'
                }`}
              >
                {recordingVideo ? <Square size={24} className="fill-white" /> : <Video size={26} />}
              </button>
            ) : (
              <button
                onClick={snapPhoto}
                aria-label="Capture photo"
                className="w-20 h-20 rounded-full border-4 border-white bg-white/25 backdrop-blur-sm flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
              >
                <span className="w-14 h-14 rounded-full bg-white flex items-center justify-center text-black">
                  <Camera size={24} />
                </span>
              </button>
            )}

            {/* Right quick Next button even before capturing */}
            {!preview && mode !== 'text' ? (
              <button
                onClick={() => (title.trim() ? setStep(2) : toast.error('Give your Drop a title'))}
                className="px-3.5 h-10 rounded-full bg-white/15 backdrop-blur-sm text-xs font-bold"
              >
                Skip
              </button>
            ) : (
              <div className="w-12" />
            )}
          </div>

          {/* Bottom Mode Switcher: DROP / VIDEO / LIVE / TEXT */}
          <div className="flex items-center justify-center gap-2 pt-1">
            {(
              [
                { key: 'drop', label: 'DROP', icon: Camera },
                { key: 'video', label: 'VIDEO', icon: Video },
                { key: 'live', label: 'LIVE', icon: Radio },
                { key: 'text', label: 'TEXT', icon: Type },
              ] as const
            ).map((m) => (
              <button
                key={m.key}
                onClick={() => {
                  if (preview) retake();
                  setMode(m.key);
                }}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wider transition-all ${
                  mode === m.key
                    ? 'bg-white text-black'
                    : 'bg-black/40 text-white/75 hover:text-white'
                }`}
              >
                <m.icon size={11} />
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={pick}
          />
        </div>
      </div>
    </div>
  );
};

export default CreateDrop;
