import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Check, Loader2, Music2, Pause, Play, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  coverUrl: string;
  previewUrl?: string;
}

interface MusicSearchPickerProps {
  selectedTitle?: string;
  selectedArtist?: string;
  onSelect: (track: MusicTrack) => void;
  onClear?: () => void;
  className?: string;
  maxHeightClass?: string;
}

const DEFAULT_QUERY = "top hits";

export const MusicSearchPicker = ({
  selectedTitle,
  selectedArtist,
  onSelect,
  onClear,
  className,
  maxHeightClass = "max-h-64",
}: MusicSearchPickerProps) => {
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingId(null);
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const term = query.trim() || DEFAULT_QUERY;
    const delay = query.trim() ? 300 : 0;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=15`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        const mapped: MusicTrack[] = (data?.results || []).map((item: any) => ({
          id: String(item.trackId),
          title: item.trackName || "Unknown Track",
          artist: item.artistName || "Unknown Artist",
          coverUrl: (item.artworkUrl100 || "").replace("100x100bb", "300x300bb"),
          previewUrl: item.previewUrl || undefined,
        }));
        setTracks(mapped);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          setTracks([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const togglePreview = (e: React.MouseEvent, track: MusicTrack) => {
    e.stopPropagation();
    if (!track.previewUrl) return;

    if (playingId === track.id) {
      stopAudio();
      return;
    }

    stopAudio();
    const audio = new Audio(track.previewUrl);
    audio.volume = 0.7;
    audio.onended = () => setPlayingId(null);
    audio.play().catch(() => setPlayingId(null));
    audioRef.current = audio;
    setPlayingId(track.id);
  };

  const handleSelect = (track: MusicTrack) => {
    stopAudio();
    onSelect(track);
  };

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search music"
          className="pl-8 pr-8 h-9 rounded-xl bg-secondary/60 border-border/50 text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {query.trim() ? "Results" : "For you"}
        </span>
        {selectedTitle && onClear && (
          <button
            type="button"
            onClick={() => {
              stopAudio();
              onClear();
            }}
            className="text-[11px] font-medium text-destructive hover:opacity-80"
          >
            Remove song
          </button>
        )}
      </div>

      <div className={cn("overflow-y-auto space-y-1 pr-0.5", maxHeightClass)}>
        {loading ? (
          <div className="py-8 flex items-center justify-center text-muted-foreground gap-2 text-xs">
            <Loader2 size={15} className="animate-spin" />
            <span>Searching songs...</span>
          </div>
        ) : tracks.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No songs found. Try another search.
          </div>
        ) : (
          tracks.map((track) => {
            const isSelected =
              !!selectedTitle &&
              track.title.toLowerCase() === selectedTitle.toLowerCase() &&
              (!selectedArtist || track.artist.toLowerCase() === selectedArtist.toLowerCase());
            const isPlaying = playingId === track.id;

            return (
              <div
                key={track.id}
                onClick={() => handleSelect(track)}
                className={cn(
                  "flex items-center gap-3 p-2 rounded-xl cursor-pointer transition-colors",
                  isSelected
                    ? "bg-primary/10 ring-1 ring-primary/30"
                    : "hover:bg-secondary/70"
                )}
              >
                <div className="w-11 h-11 rounded-lg overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                  {track.coverUrl ? (
                    <img src={track.coverUrl} alt={track.title} className="w-full h-full object-cover" />
                  ) : (
                    <Music2 size={16} className="text-muted-foreground" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate text-foreground">{track.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{track.artist}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                      <Check size={12} />
                    </span>
                  )}
                  {track.previewUrl && (
                    <button
                      type="button"
                      onClick={(e) => togglePreview(e, track)}
                      className="w-8 h-8 rounded-full bg-secondary hover:bg-secondary/80 flex items-center justify-center text-foreground transition-colors"
                      aria-label={isPlaying ? "Pause preview" : "Play preview"}
                    >
                      {isPlaying ? <Pause size={13} /> : <Play size={13} className="ml-0.5" />}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default MusicSearchPicker;
