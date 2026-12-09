import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface FluidBrandTextProps {
  text: string;
  className?: string;
}

export const FluidBrandText = ({ text, className }: FluidBrandTextProps) => {
  const containerRef = useRef<HTMLSpanElement>(null);
  const targetRef = useRef({ x: 50, y: 50 });
  const currentRef = useRef({ x: 50, y: 50 });
  const rafRef = useRef<number | null>(null);

  const [hovered, setHovered] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    let active = true;
    const tick = () => {
      if (!active) return;
      const dx = targetRef.current.x - currentRef.current.x;
      const dy = targetRef.current.y - currentRef.current.y;
      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
        currentRef.current.x += dx * 0.14;
        currentRef.current.y += dy * 0.14;
        setPos({ x: currentRef.current.x, y: currentRef.current.y });
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    targetRef.current = { x, y };
  };

  const fontStyle: React.CSSProperties = {
    fontFamily: "'Outfit', sans-serif",
  };

  const fluidBackground = `radial-gradient(circle 68px at ${pos.x}% ${pos.y}%, #ffffff 0%, #38bdf8 22%, #6366f1 44%, #f97316 66%, #facc15 84%, transparent 100%)`;

  return (
    <span
      ref={containerRef}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onPointerMove={handlePointerMove}
      style={fontStyle}
      className={cn(
        "relative inline-block font-black tracking-[-0.03em] select-none transition-transform duration-300",
        hovered && "scale-[1.03]",
        className,
      )}
    >
      {/* Base Crisp Display Text */}
      <span
        className={cn(
          "relative z-10 transition-opacity duration-300 text-[#0A0A0C]",
          hovered ? "opacity-25" : "opacity-100",
        )}
      >
        {text}
      </span>

      {/* Fluid Iridescent Chrome Overlay */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 z-20 bg-clip-text text-transparent transition-opacity duration-300",
          hovered ? "opacity-100" : "opacity-0",
        )}
        style={{
          backgroundImage: `${fluidBackground}, linear-gradient(110deg, #0ea5e9 0%, #6366f1 35%, #ec4899 65%, #f97316 100%)`,
          WebkitBackgroundClip: "text",
          filter: hovered ? "drop-shadow(0 0 10px rgba(56, 189, 248, 0.45))" : "none",
        }}
      >
        {text}
      </span>
    </span>
  );
};

export default FluidBrandText;
