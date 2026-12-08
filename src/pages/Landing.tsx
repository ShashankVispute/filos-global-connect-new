import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Radio, ShieldCheck, Camera, Clock, Sparkles, Lock, HelpCircle, Info } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import TermsModal from "@/components/auth/TermsModal";
import filosLogo from "@/assets/filos-logo.png";
import personDancing from "@/assets/landing/person-dancing.jpg";
import personLaughing from "@/assets/landing/person-laughing.jpg";
import studentCampus from "@/assets/landing/student-campus.jpg";
import studentCafe from "@/assets/landing/student-cafe.jpg";
import featureCustomize from "@/assets/landing/feature-customize.jpg";
import featureFriends from "@/assets/landing/feature-friends.jpg";
import featureChat from "@/assets/landing/feature-chat.jpg";
import featureBadges from "@/assets/landing/feature-badges.jpg";
import featureLiveDrops from "@/assets/landing/feature-live-drops.jpg";
import featureVerified from "@/assets/landing/feature-verified.jpg";
import featurePostsClips from "@/assets/landing/feature-posts-clips.jpg";

type NavSectionId = "hero" | "crossing" | "customize" | "explore" | "drops" | "faqs";

const NAV_ITEMS: { id: NavSectionId; label: string }[] = [
  { id: "hero", label: "Overview" },
  { id: "crossing", label: "Wired In" },
  { id: "customize", label: "Customize" },
  { id: "explore", label: "Explore" },
  { id: "drops", label: "Live Drops" },
  { id: "faqs", label: "FAQs" },
];

const LANDING_FAQS = [
  {
    q: "What is Filos Global Connect?",
    a: "Filos is a social and creative space combining custom expressive profiles, 24-hour Stories (with music trimming, drawing, text fonts, and location stickers), short-video Clips, Live Drops, encrypted messaging, and concert memories.",
  },
  {
    q: "What data and device permissions does Filos use?",
    a: "We collect your name, username, and email (plus optional profile details you add). Camera, microphone, and GPS location are only requested when you actively use Stories, Clips, Live rooms, or nearby Live Drops.",
  },
  {
    q: "How do Private and Public accounts work?",
    a: "You can toggle your account between Public and Private anytime in Edit Profile or Settings → Privacy & Security. When set to Private, your posts, clips, thoughts, and stories are only accessible to your followers.",
  },
  {
    q: "How does the For You feed & Clips algorithm work?",
    a: "Posts and Clips are ranked using your likes, shares, genres/interests, and category watchtime—with strict safeguards that exclude political and religious profiling or bias.",
  },
  {
    q: "What are the limits on AI Friend (Aria) and AI Fact-Check?",
    a: "To keep AI features fast and fair for everyone, each account has a daily allowance of 5 AI Friend messages and 5 AI Fact-Checks per day with token caps.",
  },
  {
    q: "What are Live Drops and Verified Stories?",
    a: "Live Drops are shared, time-limited event spaces around real locations where attendees can contribute photos, videos, voice notes, and polls. Stories captured in-app at an active event receive a Verified badge.",
  },
];

/**
 * Interactive portfolio-style dot-matrix wave canvas that reacts smoothly to mouse hover.
 */
const DotWaveCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });
  const smoothMouseRef = useRef<{ x: number; y: number; strength: number }>({
    x: -9999,
    y: -9999,
    strength: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const parent = canvas.parentElement;

    let animationFrameId: number;
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const handleMouseLeave = () => {
      mouseRef.current.active = false;
    };

    resize();
    window.addEventListener("resize", resize);
    parent?.addEventListener("mousemove", handleMouseMove);
    parent?.addEventListener("mouseleave", handleMouseLeave);

    const render = () => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);

      // Smoothly and slowly interpolate mouse position & hover strength
      const targetStrength = mouseRef.current.active ? 1 : 0;
      smoothMouseRef.current.strength +=
        (targetStrength - smoothMouseRef.current.strength) * 0.045;
      if (mouseRef.current.active) {
        if (smoothMouseRef.current.x < -1000) {
          smoothMouseRef.current.x = mouseRef.current.x;
          smoothMouseRef.current.y = mouseRef.current.y;
        } else {
          smoothMouseRef.current.x +=
            (mouseRef.current.x - smoothMouseRef.current.x) * 0.07;
          smoothMouseRef.current.y +=
            (mouseRef.current.y - smoothMouseRef.current.y) * 0.07;
        }
      }

      const cols = 42;
      const rows = 20;
      const spacingX = w / (cols - 1);
      const spacingY = (h * 0.85) / (rows - 1);
      const hoverRadius = 260;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const baseX = c * spacingX;
          const wave =
            Math.sin(c * 0.22 + time * 1.1) * 18 +
            Math.cos(r * 0.35 + time * 0.8) * 14;
          const baseY = h * 0.14 + r * spacingY + wave;

          let drawX = baseX;
          let drawY = baseY;
          let hoverInfluence = 0;

          if (smoothMouseRef.current.strength > 0.005) {
            const dx = baseX - smoothMouseRef.current.x;
            const dy = baseY - smoothMouseRef.current.y;
            const dist = Math.hypot(dx, dy);

            if (dist < hoverRadius && dist > 0.001) {
              const t = 1 - dist / hoverRadius;
              // Smoothstep falloff for soft, gradual outer edge
              const falloff = t * t * (3 - 2 * t);
              hoverInfluence = falloff * smoothMouseRef.current.strength;
              const push = hoverInfluence * 36;
              drawX += (dx / dist) * push;
              drawY += (dy / dist) * push;
            }
          }

          const depthFactor = (r / rows) * 0.8 + 0.2;
          const radius = 1.2 + depthFactor * 1.3 + hoverInfluence * 4.5;
          const alpha = Math.min(0.95, 0.12 + depthFactor * 0.24 + hoverInfluence * 0.65);

          ctx.fillStyle = `rgba(10, 10, 12, ${alpha})`;
          ctx.beginPath();
          ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      time += 0.016;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resize);
      parent?.removeEventListener("mousemove", handleMouseMove);
      parent?.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
};

const Landing = () => {
  const [scrollY, setScrollY] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState<NavSectionId>("hero");
  const [termsOpen, setTermsOpen] = useState(false);
  const crossSectionRef = useRef<HTMLDivElement>(null);
  const [crossProgress, setCrossProgress] = useState(0.5);

  const scrollToSection = (id: NavSectionId) => {
    setActiveSectionId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const currentY = window.scrollY;
        setScrollY(currentY);

        const el = crossSectionRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const vh = window.innerHeight;
          const raw = (vh - rect.top) / (vh + rect.height);
          setCrossProgress(Math.max(0, Math.min(1, raw)));
        }

        // Determine active nav section based on viewport center
        const probeY = currentY + window.innerHeight * 0.35;
        let currentActive: NavSectionId = "hero";
        for (const item of NAV_ITEMS) {
          const sectionEl = document.getElementById(item.id);
          if (sectionEl && sectionEl.offsetTop <= probeY) {
            currentActive = item.id;
          }
        }
        setActiveSectionId(currentActive);

        ticking = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Portfolio-style expanding circle behind hero text on scroll
  const circleScale = 1 + Math.min(scrollY / 115, 8.5);

  // Diagonal opposing motion for 4 visible cards (no overlap, all 4 clearly visible):
  const offsetFactor = (crossProgress - 0.5) * 2; // -1 to +1
  const diagDownX = offsetFactor * 24;
  const diagDownY = offsetFactor * 34;
  const diagUpX = -offsetFactor * 24;
  const diagUpY = -offsetFactor * 34;

  const activeDotIndex = NAV_ITEMS.findIndex((item) => item.id === activeSectionId);

  return (
    <div className="min-h-screen bg-[#B4EB1E] text-[#0A0A0C] overflow-x-hidden selection:bg-[#0A0A0C] selection:text-[#B4EB1E]">
      {/* Portfolio-Style Minimal Navbar with Working Active Underline & Smooth Scroll */}
      <header className="fixed top-0 inset-x-0 z-50 backdrop-blur-md bg-[#B4EB1E]/85 border-b border-black/10 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => scrollToSection("hero")}
            className="flex items-center gap-3 group text-left"
          >
            <div className="px-2.5 py-1 rounded-lg border border-black/20 bg-black/5 flex items-center gap-2 group-hover:bg-black/10 transition-colors">
              <img
                src={filosLogo}
                alt="Filos"
                className="w-5 h-5 rounded object-cover"
              />
              <span className="text-xs font-black tracking-widest uppercase text-[#0A0A0C]">
                FLS
              </span>
            </div>
            <span className="font-bold text-sm sm:text-base tracking-tight text-[#0A0A0C]">
              Filos Global
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSectionId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`relative py-1 transition-colors duration-200 ${
                    isActive
                      ? "text-[#0A0A0C]"
                      : "text-[#0A0A0C]/65 hover:text-[#0A0A0C]"
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 bottom-0 h-[2px] w-full bg-[#0A0A0C] transition-transform duration-300 origin-left ${
                      isActive ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </button>
              );
            })}
            <Link
              to="/auth/login"
              className="text-[#0A0A0C]/75 hover:text-[#0A0A0C] transition-colors"
            >
              Sign In
            </Link>
          </nav>

          <Link
            to="/auth/signup"
            className="px-5 py-2 rounded-full bg-[#0A0A0C] text-white text-xs sm:text-sm font-bold hover:scale-105 transition-transform duration-300 shadow-md"
          >
            Join Filos
          </Link>
        </div>
      </header>

      {/* Right-Edge Vertical Section Progress Dots (Clickable) */}
      <div className="fixed right-4 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col gap-3">
        {NAV_ITEMS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            aria-label={`Scroll to ${item.label}`}
            onClick={() => scrollToSection(item.id)}
            className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
              activeDotIndex === idx
                ? "bg-[#0A0A0C] scale-150 ring-2 ring-[#B4EB1E]"
                : "bg-[#0A0A0C]/35 hover:bg-[#0A0A0C]/70"
            }`}
          />
        ))}
      </div>

      {/* HERO SECTION: Chartreuse-Yellow (#B4EB1E) + Interactive Mouse-Reactive Dot Wave */}
      <section
        id="hero"
        className="relative min-h-screen flex flex-col items-center justify-center px-5 pt-20 pb-16 overflow-hidden bg-[#B4EB1E]"
      >
        <DotWaveCanvas />

        {/* Expanding Portfolio Circle */}
        <div
          className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-[#0A0A0C] pointer-events-none transition-transform duration-150 ease-out will-change-transform opacity-10"
          style={{
            transform: `translate(18%, 22%) scale(${circleScale})`,
          }}
        />

        <div className="relative z-10 text-center max-w-5xl mx-auto space-y-6 pointer-events-none">
          <p className="text-[11px] sm:text-xs font-mono tracking-[0.45em] uppercase text-[#0A0A0C]/70 animate-pop-in">
            S H O W C A S E · F I L O S
          </p>

          <h1 className="text-6xl sm:text-8xl lg:text-[7.5rem] font-black tracking-tighter leading-[0.9] text-[#0A0A0C] animate-pop-in">
            Connect
            <br />
            <span>out loud</span>
          </h1>

          <p className="text-sm sm:text-lg text-[#0A0A0C]/80 max-w-xl mx-auto pt-2 font-medium">
            Your space to dance, laugh, customize your profile, drop 24h moments, and chat with
            end-to-end encryption—wired in and unfiltered.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4 pointer-events-auto">
            <Link
              to="/auth/signup"
              className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#0A0A0C] text-[#B4EB1E] font-extrabold text-sm sm:text-base hover:scale-105 transition-all duration-300 shadow-xl"
            >
              <span>Create Account</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </Link>

            <Link
              to="/auth/login"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-[#0A0A0C]/30 bg-white/40 backdrop-blur-md text-[#0A0A0C] font-bold text-sm sm:text-base hover:bg-white/70 transition-all duration-300"
            >
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </section>

      {/* DIAGONAL CROSSING 4-IMAGE SHOWCASE (Clean images, no text overlays, all 4 visible) */}
      <section
        id="crossing"
        ref={crossSectionRef}
        className="scroll-mt-16 relative z-10 rounded-t-[2.5rem] -mt-6 bg-[#0A0A0C] text-white py-24 sm:py-32 px-5 sm:px-8 flex flex-col items-center justify-center overflow-hidden shadow-[0_-20px_60px_rgba(0,0,0,0.25)]"
      >
        <div className="absolute inset-0 pointer-events-none opacity-25">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[1px] bg-gradient-to-r from-transparent via-[#B4EB1E] to-transparent rotate-12" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[1px] bg-gradient-to-r from-transparent via-white to-transparent -rotate-12" />
        </div>

        <div className="max-w-7xl mx-auto w-full relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-16 sm:mb-20 space-y-3">
            <p className="text-xs font-mono tracking-[0.25em] uppercase text-[#B4EB1E]">
              00 / 04 · WIRED IN
            </p>
            <h2 className="text-4xl sm:text-6xl font-black tracking-tight">
              Dance. Laugh.{" "}
              <span className="text-[#B4EB1E]">Vibe together.</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7 py-8 items-center">
            {[
              {
                src: personDancing,
                alt: "Person dancing with phone open and wired earphones",
                border: "border-[#B4EB1E]",
                shadow: "shadow-[0_20px_50px_rgba(180,235,30,0.22)]",
                tx: diagDownX,
                ty: diagDownY,
                rot: -4 + crossProgress * 7,
              },
              {
                src: studentCampus,
                alt: "Students on campus using Filos app with wired earphones",
                border: "border-white/70",
                shadow: "shadow-[0_20px_50px_rgba(255,255,255,0.14)]",
                tx: diagUpX,
                ty: diagUpY,
                rot: 4 - crossProgress * 7,
              },
              {
                src: studentCafe,
                alt: "Student in hoodie holding smartphone with Filos app open",
                border: "border-[#B4EB1E]",
                shadow: "shadow-[0_20px_50px_rgba(180,235,30,0.22)]",
                tx: diagDownX,
                ty: diagDownY,
                rot: -3 + crossProgress * 6,
              },
              {
                src: personLaughing,
                alt: "Person laughing with phone open and wired earphones",
                border: "border-white/70",
                shadow: "shadow-[0_20px_50px_rgba(255,255,255,0.14)]",
                tx: diagUpX,
                ty: diagUpY,
                rot: 3 - crossProgress * 6,
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className={`rounded-3xl overflow-hidden border-2 ${item.border} ${item.shadow} transition-transform duration-150 ease-out will-change-transform group bg-[#0A0A0C]`}
                style={{
                  transform: `translate3d(${item.tx}px, ${item.ty}px, 0) rotate(${item.rot}deg)`,
                }}
              >
                <img
                  src={item.src}
                  alt={item.alt}
                  className="w-full h-64 sm:h-80 lg:h-96 object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STACKED SECTION 01: CHARTREUSE-YELLOW (#B4EB1E) */}
      <section
        id="customize"
        className="scroll-mt-16 relative z-20 -mt-8 rounded-t-[2.5rem] bg-[#B4EB1E] text-[#0A0A0C] px-5 sm:px-10 lg:px-16 py-20 sm:py-28 shadow-[0_-20px_60px_rgba(0,0,0,0.3)]"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-mono tracking-[0.25em] uppercase text-[#0A0A0C]/70">
              01 / 04 · CUSTOMIZE
            </p>
            <h2 className="text-5xl sm:text-7xl font-black tracking-tight leading-[0.95]">
              Customize your profile
            </h2>
            <p className="text-base sm:text-lg text-[#0A0A0C]/80 max-w-lg leading-relaxed font-medium">
              Style your space in 1 tap, set your mood status, and pin what you&apos;re watching and
              listening to right now.
            </p>

            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-black/15">
              <div>
                <p className="text-3xl sm:text-4xl font-black">1 tap</p>
                <p className="text-xs text-black/70 mt-1 font-medium">profile styling</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black">Live</p>
                <p className="text-xs text-black/70 mt-1 font-medium">mood &amp; status</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black">100%</p>
                <p className="text-xs text-black/70 mt-1 font-medium">yours to express</p>
              </div>
            </div>

            <p className="text-[11px] font-mono tracking-[0.2em] uppercase text-black/65">
              PROFILE · MOOD · CURRENTLY · CLIPS · THOUGHTS
            </p>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-md rounded-3xl overflow-hidden border border-black/15 bg-black/10 p-3 shadow-2xl hover:-translate-y-2 transition-transform duration-500">
              <img
                src={featureCustomize}
                alt="Customize your profile"
                className="w-full h-[410px] object-cover rounded-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* STACKED SECTION 02: DEEP OBSIDIAN (#0A0A0C) */}
      <section
        id="explore"
        className="scroll-mt-16 relative z-30 -mt-8 rounded-t-[2.5rem] bg-[#0A0A0C] text-white px-5 sm:px-10 lg:px-16 py-20 sm:py-28 shadow-[0_-20px_60px_rgba(0,0,0,0.3)]"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1 flex justify-center">
            <div className="w-full max-w-md rounded-3xl overflow-hidden border border-white/15 bg-white/5 p-3 shadow-2xl hover:-translate-y-2 transition-transform duration-500">
              <img
                src={featureFriends}
                alt="Find new friends"
                className="w-full h-[410px] object-cover rounded-2xl"
              />
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
            <p className="text-xs font-mono tracking-[0.25em] uppercase text-[#B4EB1E]">
              02 / 04 · EXPLORE
            </p>
            <h2 className="text-5xl sm:text-7xl font-black tracking-tight leading-[0.95]">
              Find new friends
            </h2>
            <p className="text-base sm:text-lg text-white/80 max-w-lg leading-relaxed">
              Match by shared stars—music, anime, tech, gaming, movies, and books—and connect
              without algorithmic noise.
            </p>

            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-white/15">
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#B4EB1E]">15+</p>
                <p className="text-xs text-white/70 mt-1">interest stars</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#B4EB1E]">Real</p>
                <p className="text-xs text-white/70 mt-1">friend matching</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#B4EB1E]">0</p>
                <p className="text-xs text-white/70 mt-1">feed clutter</p>
              </div>
            </div>

            <p className="text-[11px] font-mono tracking-[0.2em] uppercase text-white/55">
              TECH · MUSIC · ANIME · GAMING · MOVIES · BOOKS
            </p>
          </div>
        </div>
      </section>

      {/* STACKED SECTION 03 & 04: LIVE DROPS, VERIFIED & POSTS */}
      <section
        id="drops"
        className="scroll-mt-16 relative z-40 -mt-8 rounded-t-[2.5rem] bg-[#B4EB1E] text-[#0A0A0C] px-5 sm:px-10 lg:px-16 py-20 sm:py-28 shadow-[0_-20px_60px_rgba(0,0,0,0.25)]"
      >
        <div className="max-w-7xl mx-auto space-y-12">
          {/* Header for Live Drops, Verified & Posts */}
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-mono tracking-[0.25em] uppercase text-[#0A0A0C]/70">
              03 / 04 · LIVE DROPS · VERIFIED · POSTS
            </p>
            <h2 className="text-4xl sm:text-6xl font-black tracking-tight leading-[0.95]">
              Don&apos;t just post it. Drop it.
            </h2>
            <p className="text-base sm:text-lg text-[#0A0A0C]/80 font-medium">
              Open your device camera to start a 24-hour collaborative Live Drop, verify real-life
              moments by location, and share posts, clips &amp; AI highlights.
            </p>
          </div>

          {/* 3-Column Feature Showcase: Live Drops, Verified, Posts & Clips */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Live Drops Card */}
            <div className="group rounded-3xl bg-[#0A0A0C] text-white p-6 space-y-4 hover:-translate-y-1.5 transition-transform duration-500 flex flex-col">
              <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#B4EB1E]">
                <span className="inline-flex items-center gap-1.5">
                  <Radio size={14} />
                  Live Drops
                </span>
                <span className="inline-flex items-center gap-1 text-white/70">
                  <Clock size={12} />
                  24h
                </span>
              </div>
              <h3 className="text-2xl font-black tracking-tight">
                Collaborative 24h Stories
              </h3>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                Snap or go live straight from your camera. Friends &amp; nearby people join, add
                photos/videos, react in real time, and auto-expire after 24 hours.
              </p>
              <div className="mt-auto pt-2 rounded-2xl overflow-hidden">
                <img
                  src={featureLiveDrops}
                  alt="Live Drops collaborative 24-hour story"
                  className="w-full h-72 object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
            </div>

            {/* Verified Moments Card */}
            <div className="group rounded-3xl bg-white text-[#0A0A0C] border border-black/10 p-6 space-y-4 hover:-translate-y-1.5 transition-transform duration-500 shadow-xl flex flex-col">
              <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-emerald-700">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} />
                  Verified
                </span>
                <span className="text-black/55">GPS + Camera</span>
              </div>
              <h3 className="text-2xl font-black tracking-tight">
                Real People. Verified Places.
              </h3>
              <p className="text-xs sm:text-sm text-black/75 font-medium leading-relaxed">
                Location-verified Drops &amp; fact-checked posts ensure what you see is genuinely
                happening right there—zero recycled spam.
              </p>
              <div className="mt-auto pt-2 rounded-2xl overflow-hidden">
                <img
                  src={featureVerified}
                  alt="Verified real-life moments and fact-checked posts"
                  className="w-full h-72 object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
            </div>

            {/* Posts, Clips & AI Highlights Card */}
            <div className="group rounded-3xl bg-[#0A0A0C] text-white p-6 space-y-4 hover:-translate-y-1.5 transition-transform duration-500 flex flex-col">
              <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#B4EB1E]">
                <span className="inline-flex items-center gap-1.5">
                  <Camera size={14} />
                  Posts &amp; Clips
                </span>
                <span className="inline-flex items-center gap-1 text-white/70">
                  <Sparkles size={12} />
                  AI Reels
                </span>
              </div>
              <h3 className="text-2xl font-black tracking-tight">
                Posts, Clips &amp; Memories
              </h3>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                Share feed posts, short vertical clips, concert ticket stubs, and turn your favorite
                Drops into AI Highlight reels saved forever.
              </p>
              <div className="mt-auto pt-2 rounded-2xl overflow-hidden">
                <img
                  src={featurePostsClips}
                  alt="Posts, clips and AI highlights"
                  className="w-full h-72 object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
            </div>
          </div>

          {/* Chat & Badges Row */}
          <div className="grid md:grid-cols-2 gap-8">
            <div className="group rounded-3xl bg-[#0A0A0C] text-white p-6 sm:p-8 space-y-5 hover:-translate-y-1.5 transition-transform duration-500">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-xs font-mono tracking-[0.2em] uppercase text-[#B4EB1E]">
                  04 / 04 · CHAT
                </p>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold">
                  <Lock size={12} />
                  End-to-End Encrypted · AES-GCM 256
                </span>
              </div>
              <h3 className="text-3xl sm:text-4xl font-black tracking-tight">
                Chat with ur besties
              </h3>
              <p className="text-sm text-white/75">
                Fast DMs, group chats, and real-time conversations—encrypted in your browser with
                256-bit AES-GCM before leaving your device.
              </p>
              <img
                src={featureChat}
                alt="Chat with ur besties"
                className="w-full h-72 object-cover rounded-2xl group-hover:scale-[1.02] transition-transform duration-500"
              />
            </div>

            <div className="group rounded-3xl bg-white text-[#0A0A0C] border border-black/10 p-6 sm:p-8 space-y-5 hover:-translate-y-1.5 transition-transform duration-500 shadow-xl">
              <p className="text-xs font-mono tracking-[0.2em] uppercase text-black/60">
                BADGES &amp; MEMORIES
              </p>
              <h3 className="text-3xl sm:text-4xl font-black tracking-tight">
                Collect all the badges
              </h3>
              <p className="text-sm text-black/75 font-medium">
                Unlock glossy 3D badges, OG status stickers, and concert memories as you explore.
              </p>
              <img
                src={featureBadges}
                alt="Collect all the badges"
                className="w-full h-72 object-cover rounded-2xl group-hover:scale-[1.02] transition-transform duration-500"
              />
            </div>
          </div>

          {/* About Filos & FAQs Section */}
          <div id="faqs" className="scroll-mt-24 space-y-8 pt-4">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-xs font-mono tracking-[0.25em] uppercase text-[#6D8F00]">
                ABOUT FILOS &amp; FAQS
              </p>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-[#0A0A0C]">
                Everything about Filos
              </h2>
              <p className="text-sm sm:text-base text-black/70">
                Built for real expression, safe communities, and transparent privacy—without political or religious feed bias.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-zinc-50 border border-black/10 p-5 space-y-2">
                <Info className="w-5 h-5 text-[#6D8F00]" />
                <h3 className="font-bold text-sm text-[#0A0A0C]">All-in-One Social</h3>
                <p className="text-xs text-black/70 leading-relaxed">
                  Posts, Thoughts, short-video Clips with audio &amp; downloads, 24h Stories, and Live Drops.
                </p>
              </div>
              <div className="rounded-2xl bg-zinc-50 border border-black/10 p-5 space-y-2">
                <Lock className="w-5 h-5 text-[#6D8F00]" />
                <h3 className="font-bold text-sm text-[#0A0A0C]">Private or Public</h3>
                <p className="text-xs text-black/70 leading-relaxed">
                  Switch between Public and Private profiles anytime; private content is restricted to followers.
                </p>
              </div>
              <div className="rounded-2xl bg-zinc-50 border border-black/10 p-5 space-y-2">
                <Sparkles className="w-5 h-5 text-[#6D8F00]" />
                <h3 className="font-bold text-sm text-[#0A0A0C]">AI Companion &amp; Checks</h3>
                <p className="text-xs text-black/70 leading-relaxed">
                  Chat with Aria and run AI post fact-checks (up to 5 requests/day each with token caps).
                </p>
              </div>
              <div className="rounded-2xl bg-zinc-50 border border-black/10 p-5 space-y-2">
                <ShieldCheck className="w-5 h-5 text-[#6D8F00]" />
                <h3 className="font-bold text-sm text-[#0A0A0C]">Clear Permissions</h3>
                <p className="text-xs text-black/70 leading-relaxed">
                  Camera, mic, and GPS are only requested when you capture or tag.{" "}
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="underline font-semibold text-[#0A0A0C]"
                  >
                    Read full policy
                  </button>
                </p>
              </div>
            </div>

            <div className="max-w-3xl mx-auto rounded-3xl bg-zinc-50 border border-black/10 p-5 sm:p-7">
              <div className="flex items-center gap-2 mb-3">
                <HelpCircle className="w-5 h-5 text-[#6D8F00]" />
                <h3 className="text-lg font-black text-[#0A0A0C]">Frequently Asked Questions</h3>
              </div>
              <Accordion type="single" collapsible className="w-full">
                {LANDING_FAQS.map((item, idx) => (
                  <AccordionItem key={idx} value={`faq-${idx}`} className="border-black/10">
                    <AccordionTrigger className="text-left text-sm font-bold text-[#0A0A0C] hover:no-underline">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-xs sm:text-sm text-black/75 leading-relaxed">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#0A0A0C] text-white px-6 sm:px-12 py-12 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <p className="text-xs font-mono tracking-[0.25em] uppercase text-[#B4EB1E]">
                GET STARTED
              </p>
              <h3 className="text-3xl sm:text-4xl font-black tracking-tight">
                Ready to jump in?
              </h3>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/auth/signup"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#B4EB1E] text-[#0A0A0C] font-black text-sm hover:scale-105 transition-transform duration-300"
              >
                <span>Create Account</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/auth/login"
                className="px-7 py-3.5 rounded-full border border-white/25 text-white font-bold text-sm hover:bg-white/10 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#0A0A0C] text-white/60 py-8 px-4 text-center text-xs font-mono space-y-2">
        <p>© {new Date().getFullYear()} FILOS GLOBAL CONNECT · CONNECT. EXPRESS. BELONG.</p>
        <div className="flex items-center justify-center gap-4">
          <button type="button" onClick={() => scrollToSection("faqs")} className="hover:text-white underline">
            FAQs &amp; Website Info
          </button>
          <button type="button" onClick={() => setTermsOpen(true)} className="hover:text-white underline">
            Terms, Privacy &amp; Permissions
          </button>
        </div>
      </footer>
      <TermsModal open={termsOpen} onOpenChange={setTermsOpen} />
    </div>
  );
};

export default Landing;
