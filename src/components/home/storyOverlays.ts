export type StoryFontKey = "classic" | "modern" | "neon" | "typewriter" | "strong";
export type StoryTextBg = "none" | "solid" | "frosted";
export type StickerStyle = "light" | "dark" | "gradient";

export interface OverlayPos {
  x: number;
  y: number;
}

export interface StoryTextOverlay {
  id: string;
  text: string;
  font: StoryFontKey;
  color: string;
  bg: StoryTextBg;
  size: number; // px, e.g. 16..44
  align?: "left" | "center" | "right";
  x: number; // percentage 10..90
  y: number; // percentage 15..85
}

export interface StoryOverlays {
  texts?: StoryTextOverlay[];
  location?: string | null;
  locationPos?: OverlayPos;
  locationStyle?: StickerStyle;
  musicPos?: OverlayPos;
  pollPos?: OverlayPos;
  eventPos?: OverlayPos;
  drawingDataUrl?: string | null;
}

export const STORY_FONTS: { key: StoryFontKey; label: string; className: string }[] = [
  { key: "classic", label: "Classic", className: "font-sans font-bold tracking-normal" },
  { key: "modern", label: "Modern", className: "font-sans font-semibold uppercase tracking-widest" },
  { key: "neon", label: "Neon", className: "font-sans font-extrabold tracking-wide" },
  { key: "typewriter", label: "Typewriter", className: "font-mono font-semibold tracking-tight" },
  { key: "strong", label: "Strong", className: "font-serif font-black italic tracking-tight" },
];

export const STORY_COLORS = [
  "#ffffff",
  "#000000",
  "#e879f9",
  "#38bdf8",
  "#facc15",
  "#4ade80",
  "#fb7185",
  "#fb923c",
];

export function getStoryFontClass(font: StoryFontKey): string {
  return STORY_FONTS.find((f) => f.key === font)?.className ?? STORY_FONTS[0].className;
}

export function getStoryTextStyles(item: Pick<StoryTextOverlay, "font" | "color" | "bg" | "size">): React.CSSProperties {
  const isLight = item.color.toLowerCase() === "#ffffff";
  const base: React.CSSProperties = {
    fontSize: `${item.size}px`,
    lineHeight: 1.2,
  };

  if (item.bg === "solid") {
    return {
      ...base,
      backgroundColor: item.color,
      color: isLight ? "#000000" : "#ffffff",
      padding: "6px 14px",
      borderRadius: "12px",
    };
  }

  if (item.bg === "frosted") {
    return {
      ...base,
      backgroundColor: "rgba(0,0,0,0.48)",
      backdropFilter: "blur(8px)",
      color: item.color,
      padding: "6px 14px",
      borderRadius: "12px",
    };
  }

  if (item.font === "neon") {
    return {
      ...base,
      color: "#ffffff",
      textShadow: `0 0 8px ${item.color}, 0 0 18px ${item.color}, 0 2px 6px rgba(0,0,0,0.6)`,
    };
  }

  return {
    ...base,
    color: item.color,
    textShadow: "0 2px 8px rgba(0,0,0,0.65)",
  };
}
