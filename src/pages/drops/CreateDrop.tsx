import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  X, Music, Type, Smile, BarChart3, MapPin, Mic, Square, CalendarDays,
  ImagePlus, Loader2, Users, CircleDot, Globe, Lock, UserPlus,
  SwitchCamera, RotateCcw, Radio, Video, Camera, ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  createDrop, uploadDropMedia, kindFromFile, getPosition,
  DROP_CATEGORIES, CHALLENGES, Sticker, Visibility, Contribute,
} from '@/services/dropsApi';

const STICKERS = ['🔥', '🎉', '💛', '😍', '🎶', '✨', '📍', 'LIVE!', 'VIBES', '🏆'];
type Panel = null | 'music' | 'text' | 'stickers' | 'poll' | 'event' | 'location';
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
  const [music, setMusic] = useState({ title: '', artist: '' });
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
          stickers,
          poll: cleanPoll,
          challenge: challenge || null,
          event_info: event.name || event.date || event.venue ? event : null,
        },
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
  const input = 'w-full p-2.5 rounded-lg bg-background/90 text-foreground text-sm border border-border';

  return (
    <div className="fixed inset-0 bg-black text-white overflow-hidden">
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

      {/* Placed Stickers */}
      {stickers.map((s, i) => (
        <button
          key={i}
          onClick={() => setStickers(stickers.filter((_, j) => j !== i))}
          style={{ left: `${s.x}%`, top: `${s.y}%` }}
          className="absolute z-10 text-3xl font-black drop-shadow-lg"
          title="Tap to remove"
        >
          {s.text}
        </button>
      ))}

      <div className="relative z-10 flex flex-col h-full max-w-md mx-auto p-4">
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

        {/* Title & Attached Metadata */}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="College Fest LIVE! ✨"
          maxLength={80}
          className="mt-14 bg-transparent text-3xl font-black text-white placeholder:text-white/60 outline-none drop-shadow"
        />
        {loc.name && (
          <p className="text-sm mt-1 flex items-center gap-1 drop-shadow">
            <MapPin size={14} />
            {loc.name}
          </p>
        )}
        {music.title && (
          <p className="text-sm mt-1 flex items-center gap-1 drop-shadow">
            <Music size={14} />
            {music.title}
            {music.artist && ` · ${music.artist}`}
          </p>
        )}
        {event.name && (
          <p className="text-sm mt-1 flex items-center gap-1 drop-shadow">
            <CalendarDays size={14} />
            {event.name} {event.date}
          </p>
        )}
        {voice && <audio src={URL.createObjectURL(voice)} controls className="mt-2 h-8" />}

        {/* Right Side Creative Tools */}
        <div className="absolute right-4 top-24 flex flex-col gap-3">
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

        {/* Bottom Controls */}
        <div className="mt-auto space-y-3">
          {panel && (
            <div className="rounded-2xl bg-card text-card-foreground p-3 space-y-2 shadow-xl">
              {panel === 'music' && (
                <>
                  <input
                    className={input}
                    placeholder="Song title"
                    value={music.title}
                    onChange={(e) => setMusic({ ...music, title: e.target.value })}
                  />
                  <input
                    className={input}
                    placeholder="Artist"
                    value={music.artist}
                    onChange={(e) => setMusic({ ...music, artist: e.target.value })}
                  />
                </>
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
                <>
                  <input
                    className={input}
                    placeholder="Place name (e.g. Nashik)"
                    value={loc.name}
                    onChange={(e) => setLoc({ ...loc, name: e.target.value })}
                  />
                  <button onClick={useGps} className="text-xs text-primary">
                    {loc.lat ? '✓ GPS attached' : 'Use my current location'}
                  </button>
                </>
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
