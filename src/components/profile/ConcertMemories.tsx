import { useEffect, useState } from "react";
import { MapPin, Plus, Ticket, Trash2, Music2, Sparkles, Search, Loader2, Calendar, PenLine } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export type TicketThemeKey = "sunset" | "ocean" | "peach" | "lemon" | "emerald";

export interface ConcertMemory {
  id: string;
  title: string;
  artist: string;
  venue: string;
  date: string;
  theme: TicketThemeKey;
}

const TICKET_THEMES: Record<
  TicketThemeKey,
  { label: string; bg: string; text: string; muted: string; barcode: string }
> = {
  sunset: {
    label: "Sunset",
    bg: "from-violet-600 via-fuchsia-500 to-orange-400",
    text: "text-white",
    muted: "text-white/80",
    barcode: "bg-black/40",
  },
  ocean: {
    label: "Ocean",
    bg: "from-blue-600 via-cyan-500 to-teal-400",
    text: "text-white",
    muted: "text-white/85",
    barcode: "bg-black/35",
  },
  peach: {
    label: "Era",
    bg: "from-rose-400 via-pink-300 to-amber-200",
    text: "text-slate-900",
    muted: "text-slate-800/80",
    barcode: "bg-slate-900/45",
  },
  lemon: {
    label: "Spotlight",
    bg: "from-yellow-400 via-amber-300 to-lime-300",
    text: "text-slate-950",
    muted: "text-slate-900/75",
    barcode: "bg-slate-950/50",
  },
  emerald: {
    label: "Night",
    bg: "from-slate-900 via-emerald-700 to-teal-500",
    text: "text-white",
    muted: "text-emerald-100/80",
    barcode: "bg-black/45",
  },
};

const SAMPLE_CONCERTS: ConcertMemory[] = [
  {
    id: "sample-1",
    title: "Lolla 2024",
    artist: "Various Artists",
    venue: "Mahalaxmi Racecourse",
    date: "2024-01-28",
    theme: "sunset",
  },
  {
    id: "sample-2",
    title: "Coldplay LIVE",
    artist: "Coldplay",
    venue: "DY Patil Stadium",
    date: "2025-01-19",
    theme: "ocean",
  },
  {
    id: "sample-3",
    title: "Dil-Luminati",
    artist: "Diljit Dosanjh",
    venue: "JLN Stadium",
    date: "2024-10-26",
    theme: "lemon",
  },
];

const POPULAR_EVENTS: Omit<ConcertMemory, "id" | "theme">[] = [
  { title: "Coldplay: Music Of The Spheres", artist: "Coldplay", venue: "DY Patil Stadium, Mumbai", date: "2025-01-19" },
  { title: "Dil-Luminati Tour", artist: "Diljit Dosanjh", venue: "JLN Stadium, New Delhi", date: "2024-10-26" },
  { title: "Lollapalooza India", artist: "Various Artists", venue: "Mahalaxmi Racecourse, Mumbai", date: "2025-03-08" },
  { title: "Sunburn Festival", artist: "Various Artists", venue: "Vagator, Goa", date: "2024-12-28" },
  { title: "It Was All A Dream Tour", artist: "Karan Aujla", venue: "Mumbai", date: "2024-12-21" },
  { title: "The Brownprint Tour", artist: "AP Dhillon", venue: "New Delhi", date: "2024-12-14" },
  { title: "Mathematics Tour", artist: "Ed Sheeran", venue: "Mahalaxmi Racecourse, Mumbai", date: "2024-03-16" },
  { title: "The Eras Tour", artist: "Taylor Swift", venue: "Wembley Stadium, London", date: "2024-08-17" },
];

interface EventSearchResult {
  id: string;
  title: string;
  artist: string;
  venue: string;
  date: string;
  source: "filos" | "popular" | "musicbrainz";
}

function formatTicketDate(dateStr: string) {
  if (!dateStr) return { day: "--", month: "TBD", year: "" };
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return { day: "--", month: "TBD", year: "" };
  return {
    day: parsed.toLocaleDateString("en-US", { day: "2-digit" }),
    month: parsed.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    year: String(parsed.getFullYear()),
  };
}

interface ConcertMemoriesProps {
  profileId: string;
  isDark: boolean;
  cardStyle: string;
}

const ConcertMemories = ({ profileId, isDark, cardStyle }: ConcertMemoriesProps) => {
  const storageKey = `filos_concerts_${profileId}`;
  const [concerts, setConcerts] = useState<ConcertMemory[]>([]);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"search" | "manual">("search");
  const [eventQuery, setEventQuery] = useState("");
  const [eventResults, setEventResults] = useState<EventSearchResult[]>([]);
  const [searchingEvents, setSearchingEvents] = useState(false);

  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [venue, setVenue] = useState("");
  const [date, setDate] = useState("");
  const [theme, setTheme] = useState<TicketThemeKey>("sunset");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setConcerts(JSON.parse(saved));
      } else {
        setConcerts([]);
      }
    } catch {
      setConcerts([]);
    }
  }, [storageKey]);

  const persistConcerts = (next: ConcertMemory[]) => {
    setConcerts(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  useEffect(() => {
    if (!open || mode !== "search") return;
    const controller = new AbortController();
    const q = eventQuery.trim().toLowerCase();

    const timer = setTimeout(async () => {
      setSearchingEvents(true);
      try {
        const localMatches: EventSearchResult[] = POPULAR_EVENTS.filter(
          (ev) =>
            !q ||
            ev.title.toLowerCase().includes(q) ||
            ev.artist.toLowerCase().includes(q) ||
            ev.venue.toLowerCase().includes(q)
        ).map((ev, i) => ({ id: `pop-${i}`, ...ev, source: "popular" }));

        let dropMatches: EventSearchResult[] = [];
        try {
          const { data: dropRows } = await (supabase as any)
            .from("drops")
            .select("id, title, event_name, location_name, music_artist, starts_at")
            .not("event_name", "is", null)
            .limit(20);
          dropMatches = (dropRows || [])
            .map((d: any) => ({
              id: `drop-${d.id}`,
              title: (d.event_name || d.title || "").trim(),
              artist: (d.music_artist || "Live Event").trim(),
              venue: (d.location_name || "").trim(),
              date: d.starts_at ? String(d.starts_at).slice(0, 10) : "",
              source: "filos" as const,
            }))
            .filter(
              (ev: EventSearchResult) =>
                ev.title &&
                (!q ||
                  ev.title.toLowerCase().includes(q) ||
                  ev.artist.toLowerCase().includes(q) ||
                  ev.venue.toLowerCase().includes(q))
            );
        } catch {
          // ignore drop lookup errors
        }

        let mbMatches: EventSearchResult[] = [];
        if (q.length >= 2) {
          try {
            const res = await fetch(
              `https://musicbrainz.org/ws/2/event?query=${encodeURIComponent(eventQuery.trim())}&fmt=json&limit=10`,
              { signal: controller.signal }
            );
            if (res.ok) {
              const data = await res.json();
              mbMatches = (data?.events || []).map((ev: any) => {
                const placeRel = (ev.relations || []).find((r: any) => r.place);
                const artistRel = (ev.relations || []).find((r: any) => r.artist);
                return {
                  id: `mb-${ev.id}`,
                  title: ev.name || "Concert",
                  artist: artistRel?.artist?.name || ev.type || "Live Show",
                  venue: placeRel?.place?.name || "",
                  date: ev["life-span"]?.begin || "",
                  source: "musicbrainz" as const,
                };
              });
            }
          } catch {
            // ignore network/abort errors
          }
        }

        const seen = new Set<string>();
        const combined = [...dropMatches, ...localMatches, ...mbMatches].filter((item) => {
          const key = `${item.title.toLowerCase()}::${item.date}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });

        if (!controller.signal.aborted) {
          setEventResults(combined);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchingEvents(false);
        }
      }
    }, q ? 300 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, mode, eventQuery]);

  const handleSelectEvent = (ev: EventSearchResult) => {
    setTitle(ev.title);
    setArtist(ev.artist);
    setVenue(ev.venue);
    setDate(ev.date);
    setMode("manual");
  };

  const handleAddConcert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim() || !venue.trim()) {
      toast.error("Please fill in event name, artist, and venue");
      return;
    }

    const newConcert: ConcertMemory = {
      id: `${Date.now()}`,
      title: title.trim(),
      artist: artist.trim(),
      venue: venue.trim(),
      date: date || new Date().toISOString().slice(0, 10),
      theme,
    };

    persistConcerts([newConcert, ...concerts]);
    toast.success("Concert ticket added to your profile!");
    setTitle("");
    setArtist("");
    setVenue("");
    setDate("");
    setTheme("sunset");
    setOpen(false);
  };

  const handleDelete = (id: string) => {
    persistConcerts(concerts.filter((c) => c.id !== id));
    toast.success("Concert removed");
  };

  const handleLoadSamples = () => {
    persistConcerts(SAMPLE_CONCERTS);
    toast.success("Sample concert tickets added!");
  };

  const headingColor = isDark ? "text-white" : "text-gray-900";
  const subColor = isDark ? "text-white/70" : "text-gray-600";

  return (
    <div className={`rounded-2xl ${cardStyle} p-4 transition-all duration-500 space-y-3`}>
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-[10px] font-bold uppercase tracking-widest ${subColor}`}>
            Event Memories 🎟️
          </p>
          <h3 className={`text-sm font-black tracking-tight ${headingColor}`}>
            Concerts &amp; Shows
          </h3>
        </div>

        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) {
              setMode("search");
              setEventQuery("");
            }
          }}
        >
          <DialogTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-white/90 text-slate-900 hover:bg-white shadow-sm transition-transform hover:scale-105"
            >
              <Plus size={13} />
              <span>Add Concert</span>
            </button>
          </DialogTrigger>

          <DialogContent className="sm:max-w-md rounded-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-black">
                <Ticket className="w-5 h-5 text-fuchsia-500" />
                <span>Add Concert Memory</span>
              </DialogTitle>
            </DialogHeader>

            {/* Mode Switcher: Search Event | Add Manually */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-secondary/60">
              <button
                type="button"
                onClick={() => setMode("search")}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  mode === "search"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Search size={13} />
                <span>Search Event</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("manual")}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  mode === "manual"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <PenLine size={13} />
                <span>Add Manually</span>
              </button>
            </div>

            {mode === "search" ? (
              <div className="space-y-3 pt-1">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={eventQuery}
                    onChange={(e) => setEventQuery(e.target.value)}
                    placeholder="Search concert, artist, or festival..."
                    className="pl-8 rounded-xl"
                  />
                </div>

                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-0.5">
                  {searchingEvents ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Loader2 size={15} className="animate-spin" />
                      <span>Searching events...</span>
                    </div>
                  ) : eventResults.length === 0 ? (
                    <div className="py-8 text-center space-y-2">
                      <p className="text-xs text-muted-foreground">No matching events found.</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-xl text-xs"
                        onClick={() => {
                          setTitle(eventQuery.trim());
                          setMode("manual");
                        }}
                      >
                        Add &quot;{eventQuery.trim() || "event"}&quot; manually
                      </Button>
                    </div>
                  ) : (
                    eventResults.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => handleSelectEvent(ev)}
                        className="w-full text-left p-2.5 rounded-xl border border-border/60 hover:bg-secondary/60 transition-colors flex items-center gap-3"
                      >
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-fuchsia-500/20 to-orange-400/20 flex items-center justify-center shrink-0">
                          <Ticket size={16} className="text-fuchsia-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{ev.title}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {ev.artist}
                            {ev.venue ? ` · ${ev.venue}` : ""}
                          </p>
                        </div>
                        {ev.date && (
                          <span className="text-[11px] text-muted-foreground shrink-0 flex items-center gap-1">
                            <Calendar size={11} />
                            {ev.date}
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddConcert} className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="concert-title">Concert / Show Name</Label>
                <Input
                  id="concert-title"
                  placeholder="e.g. Coldplay LIVE, Lolla 2024"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="concert-artist">Artist / Performer</Label>
                <Input
                  id="concert-artist"
                  placeholder="e.g. Coldplay, Diljit Dosanjh"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="concert-venue">Venue</Label>
                  <Input
                    id="concert-venue"
                    placeholder="e.g. DY Patil Stadium"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="concert-date">Date</Label>
                  <Input
                    id="concert-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Ticket Style</Label>
                <div className="grid grid-cols-5 gap-2">
                  {(Object.keys(TICKET_THEMES) as TicketThemeKey[]).map((key) => {
                    const t = TICKET_THEMES[key];
                    const selected = theme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTheme(key)}
                        className={`h-10 rounded-xl bg-gradient-to-br ${t.bg} transition-all ${
                          selected
                            ? "ring-2 ring-offset-2 ring-slate-900 scale-105"
                            : "opacity-75 hover:opacity-100"
                        }`}
                        title={t.label}
                      />
                    );
                  })}
                </div>
              </div>

              <Button type="submit" className="w-full rounded-xl font-bold">
                Save Ticket Stub
              </Button>
            </form>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Empty State */}
      {concerts.length === 0 ? (
        <div
          className={`rounded-xl border border-dashed ${
            isDark ? "border-white/25 bg-black/15" : "border-black/15 bg-white/40"
          } p-4 text-center space-y-2.5`}
        >
          <p className={`text-xs font-medium ${subColor}`}>
            Showcase the concerts, festivals, and live shows you&apos;ve attended.
          </p>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-900 text-white hover:opacity-90 transition-opacity"
            >
              + Add Your First Show
            </button>
            <button
              type="button"
              onClick={handleLoadSamples}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold ${
                isDark
                  ? "bg-white/15 text-white hover:bg-white/25"
                  : "bg-black/10 text-gray-800 hover:bg-black/15"
              } transition-colors`}
            >
              <Sparkles size={12} />
              <span>Sample Tickets</span>
            </button>
          </div>
        </div>
      ) : (
        /* Ticket Stubs List */
        <div className="space-y-2.5">
          {concerts.map((concert) => {
            const style = TICKET_THEMES[concert.theme] || TICKET_THEMES.sunset;
            const d = formatTicketDate(concert.date);

            return (
              <div
                key={concert.id}
                className={`group relative flex items-stretch rounded-xl overflow-hidden bg-gradient-to-r ${style.bg} ${style.text} shadow-md hover:-translate-y-0.5 transition-all duration-300`}
              >
                {/* Left Main Ticket Content */}
                <div className="flex-1 p-3 pr-2.5 min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-85 mb-0.5">
                    <Music2 size={11} />
                    <span className="truncate">{concert.artist}</span>
                  </div>
                  <h4 className="text-sm font-black tracking-tight truncate leading-snug">
                    {concert.title}
                  </h4>
                  <div className={`flex items-center gap-1 text-[11px] font-medium mt-1 ${style.muted}`}>
                    <MapPin size={11} className="shrink-0" />
                    <span className="truncate">{concert.venue}</span>
                  </div>
                </div>

                {/* Perforated Divider + Date & Barcode Stub */}
                <div className="relative flex items-center gap-2 pl-3 pr-2.5 py-2 border-l-2 border-dashed border-black/25 shrink-0">
                  {/* Top & Bottom Ticket Notches */}
                  <span className="absolute -top-1.5 -left-[7px] w-3 h-3 rounded-full bg-black/25" />
                  <span className="absolute -bottom-1.5 -left-[7px] w-3 h-3 rounded-full bg-black/25" />

                  <div className="text-center leading-tight">
                    <p className="text-xs font-black">{d.day}</p>
                    <p className="text-[9px] font-bold uppercase">{d.month}</p>
                    <p className="text-[9px] opacity-75">{d.year}</p>
                  </div>

                  {/* Stylized Vertical Barcode */}
                  <div className="flex flex-col gap-[2px] w-4 py-1 opacity-75">
                    {[100, 60, 90, 45, 100, 70, 50, 95, 65, 100].map((w, i) => (
                      <span
                        key={i}
                        className={`h-[2px] rounded-full ${style.barcode}`}
                        style={{ width: `${w}%` }}
                      />
                    ))}
                  </div>
                </div>

                {/* Delete button on hover */}
                <button
                  type="button"
                  onClick={() => handleDelete(concert.id)}
                  aria-label={`Remove ${concert.title}`}
                  className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/35 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/60"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ConcertMemories;
