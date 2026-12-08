import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Check, Film, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MovieItem {
  id: string;
  title: string;
  subtitle: string;
  coverUrl: string;
}

interface MovieSearchPickerProps {
  selectedTitle?: string;
  onSelect: (movie: MovieItem) => void;
  onClear?: () => void;
  className?: string;
  maxHeightClass?: string;
}

const DEFAULT_QUERY = "dune";

export const MovieSearchPicker = ({
  selectedTitle,
  onSelect,
  onClear,
  className,
  maxHeightClass = "max-h-60",
}: MovieSearchPickerProps) => {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<MovieItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const term = query.trim() || DEFAULT_QUERY;
    const delay = query.trim() ? 300 : 0;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=movie,tvSeason&limit=15`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        const seen = new Set<string>();
        const mapped: MovieItem[] = [];
        for (const item of data?.results || []) {
          const title = (item.trackName || item.collectionName || "").trim();
          if (!title || seen.has(title.toLowerCase())) continue;
          seen.add(title.toLowerCase());
          const year = item.releaseDate ? String(item.releaseDate).slice(0, 4) : "";
          const kind = item.wrapperType === "collection" || item.kind === "tv-episode" ? "TV Show" : "Movie";
          const genre = item.primaryGenreName || "";
          mapped.push({
            id: String(item.trackId || item.collectionId || title),
            title,
            subtitle: [kind, genre, year].filter(Boolean).join(" · "),
            coverUrl: (item.artworkUrl100 || "").replace("100x100bb", "300x300bb"),
          });
        }
        setItems(mapped);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          setItems([]);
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

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search movies or TV shows"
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
          {query.trim() ? "Results" : "Popular"}
        </span>
        {selectedTitle && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] font-medium text-destructive hover:opacity-80"
          >
            Remove
          </button>
        )}
      </div>

      <div className={cn("overflow-y-auto space-y-1 pr-0.5", maxHeightClass)}>
        {loading ? (
          <div className="py-8 flex items-center justify-center text-muted-foreground gap-2 text-xs">
            <Loader2 size={15} className="animate-spin" />
            <span>Searching movies &amp; shows...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No movies or shows found. Try another search.
          </div>
        ) : (
          items.map((item) => {
            const isSelected = !!selectedTitle && item.title.toLowerCase() === selectedTitle.toLowerCase();
            return (
              <div
                key={item.id}
                onClick={() => onSelect(item)}
                className={cn(
                  "flex items-center gap-3 p-2 rounded-xl cursor-pointer transition-colors",
                  isSelected
                    ? "bg-primary/10 ring-1 ring-primary/30"
                    : "hover:bg-secondary/70"
                )}
              >
                <div className="w-10 h-12 rounded-lg overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                  {item.coverUrl ? (
                    <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover" />
                  ) : (
                    <Film size={16} className="text-muted-foreground" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate text-foreground">{item.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{item.subtitle}</p>
                </div>

                {isSelected && (
                  <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <Check size={12} />
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default MovieSearchPicker;
