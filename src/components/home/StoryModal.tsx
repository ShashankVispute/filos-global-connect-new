import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Camera, Image, X, MapPin, Loader2, Music2, Users, Play, Pause, ArrowRight, Sparkles,
  Type, PenTool, Undo2, Trash2, Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useRef, useState } from "react";
import { useStories } from "@/contexts/StoriesContext";
import { supabase } from "@/integrations/supabase/client";
import { getPosition, sha256, distanceM } from "@/lib/geo";
import { cn } from "@/lib/utils";
import MusicSearchPicker, { MusicTrack } from "@/components/common/MusicSearchPicker";
import {
  STORY_COLORS,
  STORY_FONTS,
  StoryFontKey,
  StoryOverlays,
  StoryTextBg,
  StoryTextOverlay,
  StickerStyle,
  getStoryFontClass,
  getStoryTextStyles,
} from "@/components/home/storyOverlays";

interface StoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEventId?: string | null;
  onPosted?: () => void;
}

type Vis = "everyone" | "public" | "private";
type ActiveSheet = null | "music" | "audience" | "text" | "draw" | "location";

interface DrawStroke {
  color: string;
  size: number;
  points: { x: number; y: number }[];
}

const db = supabase as any;
const TOTAL_PREVIEW_SEC = 30;
const WAVE_BARS = [35, 60, 85, 45, 95, 70, 50, 90, 65, 40, 80, 100, 55, 75, 45, 88, 62, 48, 92, 68, 52, 84, 58, 42, 76, 64, 90, 50, 72, 44];
const BRUSH_SIZES = [3, 6, 12];

const formatSec = (s: number) => `0:${String(Math.max(0, Math.floor(s))).padStart(2, "0")}`;

const StoryModal = ({ open, onOpenChange, defaultEventId = null, onPosted }: StoryModalProps) => {
  const { toast } = useToast();
  const { addStory } = useStories();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const canvasStageRef = useRef<HTMLDivElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fromCamera, setFromCamera] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [events, setEvents] = useState<{ id: string; title: string; dist: number }[]>([]);
  const [eventId, setEventId] = useState<string | null>(defaultEventId);
  const [vis, setVis] = useState<Vis>(defaultEventId ? "public" : "everyone");
  const [audience, setAudience] = useState("");

  // Music state
  const [selectedMusic, setSelectedMusic] = useState<MusicTrack | null>(null);
  const [musicDuration, setMusicDuration] = useState<15 | 30>(15);
  const [musicStart, setMusicStart] = useState<number>(0);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [searchingNewSong, setSearchingNewSong] = useState(false);

  // Text overlay state
  const [textOverlays, setTextOverlays] = useState<StoryTextOverlay[]>([]);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [draftFont, setDraftFont] = useState<StoryFontKey>("classic");
  const [draftColor, setDraftColor] = useState("#ffffff");
  const [draftBg, setDraftBg] = useState<StoryTextBg>("none");
  const [draftSize, setDraftSize] = useState(26);
  const [draftAlign, setDraftAlign] = useState<"left" | "center" | "right">("center");
  const draggingItemRef = useRef<{ kind: "text" | "location" | "music"; id?: string; moved: boolean } | null>(null);

  // Draw state
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [brushColor, setBrushColor] = useState("#ffffff");
  const [brushSize, setBrushSize] = useState(6);
  const isDrawingRef = useRef(false);

  // Location sticker state
  const [locationLabel, setLocationLabel] = useState<string | null>(null);
  const [locationPos, setLocationPos] = useState({ x: 50, y: 20 });
  const [locationStyle, setLocationStyle] = useState<StickerStyle>("light");
  const [musicPos, setMusicPos] = useState({ x: 50, y: 76 });
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState<string[]>([]);
  const [searchingLocation, setSearchingLocation] = useState(false);

  const stopPreviewAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setIsPreviewPlaying(false);
  };

  useEffect(() => {
    return () => stopPreviewAudio();
  }, []);

  const locate = async () => {
    setLocating(true);
    const p = await getPosition();
    setPos(p);
    if (p) {
      const { data } = await db.from("drops").select("id, title, lat, lng").gt("expires_at", new Date().toISOString()).not("lat", "is", null).limit(200);
      const near = (data || []).map((d: any) => ({ id: d.id, title: d.title, dist: distanceM(p, { lat: d.lat, lng: d.lng }) }))
        .filter((d: any) => d.dist <= 1000 || d.id === defaultEventId).sort((a: any, b: any) => a.dist - b.dist);
      setEvents(near);
    }
    setLocating(false);
  };

  useEffect(() => {
    if (open) {
      setEventId(defaultEventId);
      setVis(defaultEventId ? "public" : "everyone");
      locate();
    } else {
      stopPreviewAudio();
    }
  }, [open, defaultEventId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep musicStart within [0, 30 - musicDuration]
  const maxStart = TOTAL_PREVIEW_SEC - musicDuration;
  useEffect(() => {
    if (musicStart > maxStart) setMusicStart(maxStart);
  }, [musicDuration, maxStart, musicStart]);

  // Sync live preview audio loop when trimming
  useEffect(() => {
    const audio = previewAudioRef.current;
    if (!audio || !isPreviewPlaying) return;
    audio.currentTime = musicStart;
    const endSec = musicStart + musicDuration;
    audio.ontimeupdate = () => {
      if (audio.currentTime >= endSec) {
        audio.currentTime = musicStart;
      }
    };
  }, [musicStart, musicDuration, isPreviewPlaying]);

  // Redraw strokes onto canvas whenever strokes or stage size changes
  useEffect(() => {
    const canvas = drawCanvasRef.current;
    const stage = canvasStageRef.current;
    if (!canvas || !stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width && rect.height && (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height))) {
      canvas.width = Math.round(rect.width);
      canvas.height = Math.round(rect.height);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes) {
      if (s.points.length === 0) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(s.points[0].x * canvas.width, s.points[0].y * canvas.height);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x * canvas.width, s.points[i].y * canvas.height);
      }
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x * canvas.width + 0.1, s.points[0].y * canvas.height + 0.1);
      }
      ctx.stroke();
    }
  }, [strokes, previewImage, activeSheet]);

  // Search places via OpenStreetMap Nominatim when Location sheet is open (auto-suggest after 3 chars)
  useEffect(() => {
    if (activeSheet !== "location" || locationQuery.trim().length < 3) {
      setLocationResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingLocation(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationQuery.trim())}&limit=6`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Location search failed");
        const data = await res.json();
        const names: string[] = (data || []).map((item: any) => {
          const parts = String(item.display_name || "").split(",").map((p) => p.trim()).filter(Boolean);
          return parts.slice(0, 2).join(", ");
        }).filter(Boolean);
        setLocationResults([...new Set(names)]);
      } catch (err: any) {
        if (err?.name !== "AbortError") setLocationResults([]);
      } finally {
        if (!controller.signal.aborted) setSearchingLocation(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeSheet, locationQuery]);

  const useCurrentGpsLocation = async () => {
    if (!pos) {
      toast({ title: "Location unavailable", description: "Allow location permission or type a place below.", variant: "destructive" });
      return;
    }
    setSearchingLocation(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.lat}&lon=${pos.lng}`);
      const data = await res.json();
      const addr = data?.address || {};
      const label = [addr.suburb || addr.neighbourhood || addr.city || addr.town || addr.village, addr.state || addr.country]
        .filter(Boolean)
        .slice(0, 2)
        .join(", ");
      setLocationLabel(label || "Current Location");
      setActiveSheet(null);
    } catch {
      setLocationLabel("Current Location");
      setActiveSheet(null);
    } finally {
      setSearchingLocation(false);
    }
  };

  const toggleTrimPreview = () => {
    if (!selectedMusic?.previewUrl) return;
    if (isPreviewPlaying) {
      stopPreviewAudio();
      return;
    }
    stopPreviewAudio();
    const audio = new Audio(selectedMusic.previewUrl);
    audio.volume = 0.7;
    audio.onloadedmetadata = () => {
      audio.currentTime = musicStart;
    };
    const endSec = musicStart + musicDuration;
    audio.ontimeupdate = () => {
      if (audio.currentTime >= endSec) {
        audio.currentTime = musicStart;
      }
    };
    audio.play().then(() => setIsPreviewPlaying(true)).catch(() => setIsPreviewPlaying(false));
    previewAudioRef.current = audio;
  };

  const handleFileSelect = (camera: boolean) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/") && !f.type.startsWith("video/")) {
      return toast({ title: "Invalid file", description: "Please select an image or video", variant: "destructive" });
    }
    setFile(f);
    setFromCamera(camera);
    setPreviewImage(URL.createObjectURL(f));
  };

  const openTextEditor = (existing?: StoryTextOverlay) => {
    if (existing) {
      setEditingTextId(existing.id);
      setDraftText(existing.text);
      setDraftFont(existing.font);
      setDraftColor(existing.color);
      setDraftBg(existing.bg);
      setDraftSize(existing.size);
      setDraftAlign(existing.align || "center");
    } else {
      setEditingTextId(null);
      setDraftText("");
      setDraftFont("classic");
      setDraftColor("#ffffff");
      setDraftBg("none");
      setDraftSize(26);
      setDraftAlign("center");
    }
    setActiveSheet("text");
  };

  const saveDraftText = () => {
    const trimmed = draftText.trim();
    if (!trimmed) {
      if (editingTextId) {
        setTextOverlays((prev) => prev.filter((t) => t.id !== editingTextId));
      }
      setActiveSheet(null);
      return;
    }
    if (editingTextId) {
      setTextOverlays((prev) =>
        prev.map((t) =>
          t.id === editingTextId
            ? { ...t, text: trimmed, font: draftFont, color: draftColor, bg: draftBg, size: draftSize, align: draftAlign }
            : t
        )
      );
    } else {
      setTextOverlays((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          text: trimmed,
          font: draftFont,
          color: draftColor,
          bg: draftBg,
          size: draftSize,
          align: draftAlign,
          x: 50,
          y: 45,
        },
      ]);
    }
    setActiveSheet(null);
  };

  // Drawing pointer handlers
  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleDrawPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeSheet !== "draw") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getNormalizedPoint(e);
    setStrokes((prev) => [...prev, { color: brushColor, size: brushSize, points: [pt] }]);
  };

  const handleDrawPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activeSheet !== "draw") return;
    const pt = getNormalizedPoint(e);
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      return [...prev.slice(0, -1), { ...last, points: [...last.points, pt] }];
    });
  };

  const handleDrawPointerUp = () => {
    isDrawingRef.current = false;
  };

  // Dragging stickers (text, location, music) on canvas
  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingItemRef.current;
    if (!drag || !canvasStageRef.current) return;
    const rect = canvasStageRef.current.getBoundingClientRect();
    const x = Math.min(90, Math.max(10, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(85, Math.max(15, ((e.clientY - rect.top) / rect.height) * 100));
    drag.moved = true;
    if (drag.kind === "text" && drag.id) {
      setTextOverlays((prev) => prev.map((t) => (t.id === drag.id ? { ...t, x, y } : t)));
    } else if (drag.kind === "location") {
      setLocationPos({ x, y });
    } else if (drag.kind === "music") {
      setMusicPos({ x, y });
    }
  };

  const handleStagePointerUp = () => {
    draggingItemRef.current = null;
  };

  const reset = () => {
    stopPreviewAudio();
    setPreviewImage(null);
    setFile(null);
    setAudience("");
    setSelectedMusic(null);
    setMusicDuration(15);
    setMusicStart(0);
    setActiveSheet(null);
    setSearchingNewSong(false);
    setTextOverlays([]);
    setStrokes([]);
    setLocationLabel(null);
    setLocationPos({ x: 50, y: 20 });
    setLocationStyle("light");
    setMusicPos({ x: 50, y: 76 });
    setLocationQuery("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const handleUploadStory = async () => {
    if (!file) return;
    if (vis !== "everyone" && !eventId) {
      return toast({ title: "Pick an event", description: "Public and private event stories need an event", variant: "destructive" });
    }
    stopPreviewAudio();
    setIsUploading(true);
    try {
      let ids: string[] = [];
      const names = audience.split(/[\s,]+/).map((s) => s.replace(/^@/, "").toLowerCase()).filter(Boolean);
      if (vis === "private" && names.length) {
        const { data } = await supabase.from("profiles").select("id, username").in("username", names);
        ids = (data || []).map((p: any) => p.id);
        if (ids.length < names.length) toast({ title: "Some usernames weren't found", description: "Only found users were added" });
      }
      const hash = await sha256(file).catch(() => null);

      const drawingDataUrl = strokes.length > 0 && drawCanvasRef.current ? drawCanvasRef.current.toDataURL("image/png") : null;
      const hasOverlays = textOverlays.length > 0 || !!locationLabel || !!drawingDataUrl || !!selectedMusic;
      const overlays: StoryOverlays | null = hasOverlays
        ? {
            texts: textOverlays.length ? textOverlays : undefined,
            location: locationLabel || undefined,
            locationPos: locationLabel ? locationPos : undefined,
            locationStyle: locationLabel ? locationStyle : undefined,
            musicPos: selectedMusic ? musicPos : undefined,
            drawingDataUrl: drawingDataUrl || undefined,
          }
        : null;

      await addStory(file, {
        capturedInApp: fromCamera,
        eventDropId: eventId,
        visibility: vis,
        position: pos,
        hash,
        audience: ids,
        musicTitle: selectedMusic?.title || null,
        musicArtist: selectedMusic?.artist || null,
        musicCover: selectedMusic?.coverUrl || null,
        musicPreviewUrl: selectedMusic?.previewUrl || null,
        musicStartSeconds: selectedMusic ? musicStart : 0,
        musicDurationSeconds: selectedMusic ? musicDuration : 15,
        overlays,
      });
      toast({ title: "Story shared", description: "Your story is live for 24 hours" });
      reset();
      onPosted?.();
      onOpenChange(false);
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message || "Try again", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const VIS_OPTIONS: { k: Vis; label: string; hint: string }[] = [
    { k: "everyone", label: "Everyone", hint: "Normal story" },
    { k: "public", label: "Event public", hint: "Anyone around the event" },
    { k: "private", label: "Event private", hint: "Attendees + people you pick" },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent
        className={cn(
          "p-0 overflow-hidden border-0",
          previewImage
            ? "max-w-md h-[90vh] bg-black text-white rounded-2xl"
            : "max-w-sm bg-zinc-950 text-white rounded-2xl p-5"
        )}
      >
        <input ref={fileInputRef} type="file" accept="image/*,video/*" onChange={handleFileSelect(false)} className="hidden" />
        <input ref={cameraInputRef} type="file" accept="image/*,video/*" capture="environment" onChange={handleFileSelect(true)} className="hidden" />

        {!previewImage ? (
          <div className="space-y-4">
            <DialogHeader className="text-left">
              <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles size={18} className="text-fuchsia-400" />
                Create story
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-400">
                Capture in-app at an event for a Verified badge, or pick from your gallery.
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2.5 p-6 rounded-2xl bg-gradient-to-br from-fuchsia-600 to-indigo-600 hover:opacity-95 transition-opacity text-white shadow-lg"
              >
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                  <Camera size={24} />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold">Camera</p>
                  <p className="text-[11px] text-white/80">Verified capture</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2.5 p-6 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 transition-colors text-white"
              >
                <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center">
                  <Image size={24} className="text-zinc-200" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold">Gallery</p>
                  <p className="text-[11px] text-zinc-400">Photos &amp; videos</p>
                </div>
              </button>
            </div>
          </div>
        ) : (
          <div className="relative w-full h-full flex flex-col bg-black">
            {/* Full-bleed Story Media + Interactive Overlays */}
            <div
              ref={canvasStageRef}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              className="relative flex-1 min-h-0 w-full overflow-hidden select-none"
            >
              {file?.type.startsWith("video") ? (
                <video src={previewImage} className="w-full h-full object-cover" autoPlay loop playsInline />
              ) : (
                <img src={previewImage} alt="Story preview" className="w-full h-full object-cover" />
              )}

              {/* Drawing Canvas Layer */}
              <canvas
                ref={drawCanvasRef}
                onPointerDown={handleDrawPointerDown}
                onPointerMove={handleDrawPointerMove}
                onPointerUp={handleDrawPointerUp}
                onPointerCancel={handleDrawPointerUp}
                className={cn(
                  "absolute inset-0 w-full h-full z-[15]",
                  activeSheet === "draw" ? "cursor-crosshair touch-none" : "pointer-events-none"
                )}
              />

              {/* Subtle top & bottom gradients */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 to-transparent z-[14]" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/80 to-transparent z-[14]" />

              {/* Draggable Text Overlays */}
              {textOverlays.map((item) => (
                <div
                  key={item.id}
                  onPointerDown={(e) => {
                    if (activeSheet) return;
                    e.stopPropagation();
                    draggingItemRef.current = { kind: "text", id: item.id, moved: false };
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeSheet) return;
                    if (!draggingItemRef.current?.moved) openTextEditor(item);
                  }}
                  className={cn(
                    "absolute z-[18] -translate-x-1/2 -translate-y-1/2 max-w-[85%] break-words whitespace-pre-wrap cursor-grab active:cursor-grabbing touch-none",
                    item.align === "left" ? "text-left" : item.align === "right" ? "text-right" : "text-center",
                    getStoryFontClass(item.font)
                  )}
                  style={{
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    ...getStoryTextStyles(item),
                  }}
                >
                  {item.text}
                </div>
              ))}

              {/* Draggable Location Sticker */}
              {locationLabel && !activeSheet && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    draggingItemRef.current = { kind: "location", moved: false };
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!draggingItemRef.current?.moved) setActiveSheet("location");
                  }}
                  style={{ left: `${locationPos.x}%`, top: `${locationPos.y}%` }}
                  className={cn(
                    "absolute -translate-x-1/2 -translate-y-1/2 z-[18] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl shadow-lg text-xs font-bold cursor-grab active:cursor-grabbing touch-none",
                    locationStyle === "dark"
                      ? "bg-black/75 text-white border border-white/15 backdrop-blur-md"
                      : locationStyle === "gradient"
                        ? "bg-gradient-to-r from-fuchsia-600 to-orange-500 text-white"
                        : "bg-white/95 text-slate-900"
                  )}
                >
                  <MapPin size={13} className={locationStyle === "light" ? "text-fuchsia-600 shrink-0" : "text-white shrink-0"} />
                  <span>{locationLabel}</span>
                </button>
              )}

              {/* Top Floating Instagram-style Toolbar */}
              {activeSheet !== "draw" && activeSheet !== "text" && (
                <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={reset}
                    className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/70 transition-colors shrink-0"
                    aria-label="Discard story"
                  >
                    <X size={18} />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openTextEditor()}
                      className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/70 transition-colors"
                      title="Add text"
                      aria-label="Add text"
                    >
                      <Type size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSheet("draw")}
                      className={cn(
                        "w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center transition-colors",
                        strokes.length > 0 ? "bg-fuchsia-600/90 text-white" : "bg-black/50 text-white hover:bg-black/70"
                      )}
                      title="Draw"
                      aria-label="Draw"
                    >
                      <PenTool size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSheet("location")}
                      className={cn(
                        "w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center transition-colors",
                        locationLabel ? "bg-fuchsia-600/90 text-white" : "bg-black/50 text-white hover:bg-black/70"
                      )}
                      title="Location"
                      aria-label="Add location"
                    >
                      <MapPin size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSearchingNewSong(!selectedMusic);
                        setActiveSheet("music");
                      }}
                      className={cn(
                        "h-9 px-2.5 rounded-full backdrop-blur-md flex items-center gap-1 text-xs font-semibold transition-colors",
                        selectedMusic ? "bg-fuchsia-600/90 text-white" : "bg-black/50 text-white hover:bg-black/70"
                      )}
                      title="Music"
                    >
                      <Music2 size={15} />
                      {selectedMusic && <span>{musicDuration}s</span>}
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSheet("audience")}
                      className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/70 transition-colors"
                      title="Story settings"
                      aria-label="Story settings"
                    >
                      <Users size={15} />
                    </button>
                  </div>
                </div>
              )}

              {/* Draggable Music Sticker on Canvas */}
              {selectedMusic && !activeSheet && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    draggingItemRef.current = { kind: "music", moved: false };
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!draggingItemRef.current?.moved) {
                      setSearchingNewSong(false);
                      setActiveSheet("music");
                    }
                  }}
                  style={{ left: `${musicPos.x}%`, top: `${musicPos.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-black/65 backdrop-blur-md border border-white/15 text-white shadow-xl max-w-[85%] hover:bg-black/80 transition-colors cursor-grab active:cursor-grabbing touch-none"
                >
                  {selectedMusic.coverUrl ? (
                    <img src={selectedMusic.coverUrl} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                      <Music2 size={16} />
                    </div>
                  )}
                  <div className="text-left min-w-0">
                    <p className="text-xs font-semibold truncate">{selectedMusic.title}</p>
                    <p className="text-[11px] text-white/75 truncate">
                      {selectedMusic.artist} · {formatSec(musicStart)}–{formatSec(musicStart + musicDuration)}
                    </p>
                  </div>
                </button>
              )}

              {/* Bottom Bar: Location + Share Story CTA */}
              {!activeSheet && (
                <div className="absolute bottom-3 inset-x-3 z-20 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md text-[11px] text-white/85 truncate">
                    <MapPin size={12} className="shrink-0 text-fuchsia-400" />
                    <span className="truncate">
                      {locating ? "Locating..." : pos ? (fromCamera ? "Verified location" : "Location ready") : "No location"}
                    </span>
                  </div>

                  <Button
                    onClick={handleUploadStory}
                    disabled={isUploading || locating}
                    className="h-10 px-5 rounded-full bg-white text-black hover:bg-zinc-200 font-semibold text-xs flex items-center gap-1.5 shadow-lg shrink-0"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Sharing...</span>
                      </>
                    ) : (
                      <>
                        <span>Your story</span>
                        <ArrowRight size={14} />
                      </>
                    )}
                  </Button>
                </div>
              )}

              {/* ── Draw Mode Controls ── */}
              {activeSheet === "draw" && (
                <>
                  <div className="absolute top-3 inset-x-3 z-30 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                        disabled={strokes.length === 0}
                        className="h-9 px-3 rounded-full bg-black/60 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
                      >
                        <Undo2 size={14} />
                        <span>Undo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStrokes([])}
                        disabled={strokes.length === 0}
                        className="h-9 px-3 rounded-full bg-black/60 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                        <span>Clear</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSheet(null)}
                      className="h-9 px-4 rounded-full bg-white text-black text-xs font-bold"
                    >
                      Done
                    </button>
                  </div>

                  <div className="absolute bottom-4 inset-x-3 z-30 flex flex-col gap-3 items-center">
                    {/* Brush Size Dots */}
                    <div className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md">
                      {BRUSH_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setBrushSize(sz)}
                          className={cn(
                            "w-7 h-7 rounded-full flex items-center justify-center transition-all",
                            brushSize === sz ? "bg-white/25 ring-1 ring-white" : "opacity-70 hover:opacity-100"
                          )}
                          aria-label={`Brush size ${sz}`}
                        >
                          <span
                            className="rounded-full bg-white block"
                            style={{ width: `${sz + 4}px`, height: `${sz + 4}px` }}
                          />
                        </button>
                      ))}
                    </div>

                    {/* Brush Colors */}
                    <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-black/60 backdrop-blur-md">
                      {STORY_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setBrushColor(c)}
                          className={cn(
                            "w-6 h-6 rounded-full border-2 transition-transform",
                            brushColor === c ? "border-white scale-115" : "border-white/30"
                          )}
                          style={{ backgroundColor: c }}
                          aria-label={`Color ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* ── Text Overlay Editor Sheet ── */}
              {activeSheet === "text" && (
                <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-md flex flex-col justify-between p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDraftBg((b) => (b === "none" ? "solid" : b === "solid" ? "frosted" : "none"));
                        }}
                        className="h-9 px-3 rounded-full bg-white/15 text-white text-xs font-semibold"
                      >
                        Bg: {draftBg}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraftAlign((a) => (a === "center" ? "left" : a === "left" ? "right" : "center"))}
                        className="h-9 px-3 rounded-full bg-white/15 text-white text-xs font-semibold capitalize"
                      >
                        {draftAlign}
                      </button>
                      {editingTextId && (
                        <button
                          type="button"
                          onClick={() => {
                            setTextOverlays((prev) => prev.filter((t) => t.id !== editingTextId));
                            setActiveSheet(null);
                          }}
                          className="h-9 px-3 rounded-full bg-rose-500/25 text-rose-300 text-xs font-semibold flex items-center gap-1"
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={saveDraftText}
                      className="h-9 px-4 rounded-full bg-white text-black text-xs font-bold"
                    >
                      Done
                    </button>
                  </div>

                  {/* Live Text Input Preview */}
                  <div className="flex-1 flex items-center justify-center px-2">
                    <textarea
                      autoFocus
                      rows={3}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      placeholder="Type something..."
                      className={cn(
                        "w-full bg-transparent border-0 outline-none text-center resize-none placeholder:text-white/40",
                        getStoryFontClass(draftFont)
                      )}
                      style={getStoryTextStyles({
                        font: draftFont,
                        color: draftColor,
                        bg: draftBg,
                        size: draftSize,
                      })}
                    />
                  </div>

                  {/* Font, Size & Color Controls */}
                  <div className="space-y-3">
                    {/* Size Slider */}
                    <div className="flex items-center gap-3 px-3 py-2 rounded-full bg-black/50">
                      <span className="text-[11px] font-semibold text-zinc-300 shrink-0">Size</span>
                      <input
                        type="range"
                        min={16}
                        max={44}
                        value={draftSize}
                        onChange={(e) => setDraftSize(Number(e.target.value))}
                        className="flex-1 accent-fuchsia-500 cursor-pointer"
                      />
                      <span className="text-[11px] font-mono text-zinc-300 w-8 text-right">{draftSize}px</span>
                    </div>

                    {/* Font Style Pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {STORY_FONTS.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => setDraftFont(f.key)}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-xs shrink-0 transition-colors",
                            f.className,
                            draftFont === f.key
                              ? "bg-white text-black"
                              : "bg-white/15 text-white hover:bg-white/25"
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    {/* Color Swatches */}
                    <div className="flex items-center justify-center gap-2">
                      {STORY_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setDraftColor(c)}
                          className={cn(
                            "w-6 h-6 rounded-full border-2 transition-transform",
                            draftColor === c ? "border-white scale-115" : "border-white/30"
                          )}
                          style={{ backgroundColor: c }}
                          aria-label={`Text color ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── Location Picker Sheet ── */}
              {activeSheet === "location" && (
                <div className="absolute inset-0 z-30 bg-zinc-950/95 backdrop-blur-xl flex flex-col p-4">
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <MapPin size={15} className="text-fuchsia-400" />
                      Add location
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveSheet(null)}
                      className="text-xs font-semibold text-fuchsia-400 hover:text-fuchsia-300"
                    >
                      Done
                    </button>
                  </div>

                  <div className="py-3 space-y-3 flex-1 min-h-0 overflow-y-auto">
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                      <Input
                        value={locationQuery}
                        onChange={(e) => setLocationQuery(e.target.value)}
                        placeholder="Type 3+ letters to search place..."
                        className="pl-8 rounded-xl bg-zinc-900 border-zinc-800 text-white"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-zinc-400 mr-1">Style:</span>
                      {(["light", "dark", "gradient"] as StickerStyle[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setLocationStyle(st)}
                          className={cn(
                            "px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize",
                            locationStyle === st ? "bg-fuchsia-600 text-white" : "bg-zinc-900 text-zinc-300 border border-zinc-800"
                          )}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="flex-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-800 text-xs"
                        onClick={useCurrentGpsLocation}
                        disabled={searchingLocation}
                      >
                        <MapPin size={13} className="mr-1.5 text-fuchsia-400" />
                        Use current location
                      </Button>
                      {locationLabel && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 text-xs"
                          onClick={() => {
                            setLocationLabel(null);
                            setActiveSheet(null);
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>

                    {locationQuery.trim() && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full justify-start rounded-xl bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800 text-xs"
                        onClick={() => {
                          setLocationLabel(locationQuery.trim());
                          setActiveSheet(null);
                        }}
                      >
                        <MapPin size={13} className="mr-2 text-fuchsia-400" />
                        Use &quot;{locationQuery.trim()}&quot;
                      </Button>
                    )}

                    {searchingLocation ? (
                      <div className="py-6 flex items-center justify-center gap-2 text-xs text-zinc-400">
                        <Loader2 size={14} className="animate-spin" />
                        <span>Finding places...</span>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {locationResults.map((place) => (
                          <button
                            key={place}
                            type="button"
                            onClick={() => {
                              setLocationLabel(place);
                              setActiveSheet(null);
                            }}
                            className="w-full text-left px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-white flex items-center gap-2"
                          >
                            <MapPin size={13} className="text-fuchsia-400 shrink-0" />
                            <span className="truncate">{place}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── Music Search & 15s/30s Start-Time Trimmer Sheet ── */}
              {activeSheet === "music" && (
                <div className="absolute inset-0 z-30 bg-zinc-950/95 backdrop-blur-xl flex flex-col p-4">
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-800 shrink-0">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Music2 size={16} className="text-fuchsia-400" />
                      {selectedMusic && !searchingNewSong ? "Trim music clip" : "Add music"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        stopPreviewAudio();
                        setActiveSheet(null);
                      }}
                      className="text-xs font-semibold text-fuchsia-400 hover:text-fuchsia-300"
                    >
                      Done
                    </button>
                  </div>

                  {selectedMusic && !searchingNewSong ? (
                    <div className="flex-1 flex flex-col justify-between py-4 space-y-5 overflow-y-auto">
                      <div className="flex items-center gap-3 p-3 rounded-2xl bg-zinc-900 border border-zinc-800">
                        {selectedMusic.coverUrl && (
                          <img src={selectedMusic.coverUrl} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{selectedMusic.title}</p>
                          <p className="text-xs text-zinc-400 truncate">{selectedMusic.artist}</p>
                        </div>
                        {selectedMusic.previewUrl && (
                          <button
                            type="button"
                            onClick={toggleTrimPreview}
                            className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center shrink-0 hover:bg-zinc-200 transition-colors"
                            aria-label={isPreviewPlaying ? "Pause clip" : "Play clip"}
                          >
                            {isPreviewPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Clip duration</p>
                        <div className="grid grid-cols-2 gap-2">
                          {([15, 30] as const).map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => {
                                setMusicDuration(sec);
                                if (sec === 30) setMusicStart(0);
                              }}
                              className={cn(
                                "py-2.5 rounded-xl text-xs font-bold border transition-all",
                                musicDuration === sec
                                  ? "bg-fuchsia-600 border-fuchsia-500 text-white"
                                  : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800"
                              )}
                            >
                              {sec} seconds
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3 p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-zinc-300">Start from</span>
                          <span className="font-mono text-fuchsia-400 font-semibold">
                            {formatSec(musicStart)} → {formatSec(musicStart + musicDuration)}
                          </span>
                        </div>

                        <div className="relative h-12 flex items-center gap-1 px-1">
                          {WAVE_BARS.map((h, i) => {
                            const barSec = (i / WAVE_BARS.length) * TOTAL_PREVIEW_SEC;
                            const inWindow = barSec >= musicStart && barSec < musicStart + musicDuration;
                            return (
                              <div
                                key={i}
                                className={cn(
                                  "flex-1 rounded-full transition-colors",
                                  inWindow ? "bg-fuchsia-500" : "bg-zinc-700"
                                )}
                                style={{ height: `${h}%` }}
                              />
                            );
                          })}
                        </div>

                        <input
                          type="range"
                          min={0}
                          max={maxStart}
                          step={1}
                          value={musicStart}
                          disabled={maxStart === 0}
                          onChange={(e) => setMusicStart(Number(e.target.value))}
                          className="w-full accent-fuchsia-500 cursor-pointer disabled:opacity-40"
                        />
                        <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
                          <span>0:00</span>
                          <span>{maxStart === 0 ? "Full 30s clip selected" : `Max start ${formatSec(maxStart)}`}</span>
                          <span>0:30</span>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <Button
                          type="button"
                          variant="outline"
                          className="flex-1 bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800 rounded-xl"
                          onClick={() => {
                            stopPreviewAudio();
                            setSearchingNewSong(true);
                          }}
                        >
                          Change song
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl"
                          onClick={() => {
                            stopPreviewAudio();
                            setSelectedMusic(null);
                            setActiveSheet(null);
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0 pt-3 overflow-y-auto">
                      <MusicSearchPicker
                        selectedTitle={selectedMusic?.title}
                        selectedArtist={selectedMusic?.artist}
                        onSelect={(track) => {
                          setSelectedMusic(track);
                          setMusicStart(0);
                          setSearchingNewSong(false);
                        }}
                        onClear={() => {
                          stopPreviewAudio();
                          setSelectedMusic(null);
                          setActiveSheet(null);
                        }}
                        maxHeightClass="max-h-[55vh]"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* ── Audience & Event Sheet ── */}
              {activeSheet === "audience" && (
                <div className="absolute inset-0 z-30 bg-zinc-950/95 backdrop-blur-xl flex flex-col p-4">
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                    <h3 className="text-sm font-bold text-white">Story settings</h3>
                    <button
                      type="button"
                      onClick={() => setActiveSheet(null)}
                      className="text-xs font-semibold text-fuchsia-400 hover:text-fuchsia-300"
                    >
                      Done
                    </button>
                  </div>

                  <div className="py-4 space-y-5 overflow-y-auto">
                    <div>
                      <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Event</p>
                      <select
                        value={eventId || ""}
                        onChange={(e) => {
                          const v = e.target.value || null;
                          setEventId(v);
                          if (!v) setVis("everyone");
                          else if (vis === "everyone") setVis("public");
                        }}
                        className="w-full h-10 rounded-xl bg-zinc-900 border border-zinc-800 px-3 text-sm text-white"
                      >
                        <option value="">No event</option>
                        {events.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title} · {Math.round(ev.dist)}m away
                          </option>
                        ))}
                      </select>
                      {!locating && pos && events.length === 0 && (
                        <p className="text-xs text-zinc-500 mt-1.5">No live events within 1 km.</p>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Who can see</p>
                      <div className="space-y-2">
                        {VIS_OPTIONS.map((v) => (
                          <button
                            key={v.k}
                            type="button"
                            disabled={v.k !== "everyone" && !eventId}
                            onClick={() => setVis(v.k)}
                            className={cn(
                              "w-full rounded-xl p-3 text-left text-xs border disabled:opacity-40 transition-colors",
                              vis === v.k
                                ? "border-fuchsia-500 bg-fuchsia-500/15 text-white"
                                : "border-zinc-800 bg-zinc-900 text-zinc-300"
                            )}
                          >
                            <span className="font-bold block text-sm">{v.label}</span>
                            <span className="text-zinc-400">{v.hint}</span>
                          </button>
                        ))}
                      </div>
                      {vis === "private" && (
                        <input
                          value={audience}
                          onChange={(e) => setAudience(e.target.value)}
                          placeholder="Also share with: @user1, @user2"
                          className="mt-2.5 w-full h-10 rounded-xl bg-zinc-900 border border-zinc-800 px-3 text-sm text-white"
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default StoryModal;
