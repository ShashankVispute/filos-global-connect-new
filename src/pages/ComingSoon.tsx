import { useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, Rocket, Building2, Sparkles, Megaphone, Baby } from "lucide-react";

const featureMap: Record<string, { icon: React.ElementType; label: string; color: string; gradient: string }> = {
  brand: {
    icon: Building2,
    label: "Brand Dashboard",
    color: "text-indigo-400",
    gradient: "from-indigo-500/20 to-purple-500/20",
  },
  creator: {
    icon: Sparkles,
    label: "Creator Hub",
    color: "text-amber-400",
    gradient: "from-amber-500/20 to-orange-500/20",
  },
  deals: {
    icon: Megaphone,
    label: "Deal Board",
    color: "text-emerald-400",
    gradient: "from-emerald-500/20 to-teal-500/20",
  },
  kidsmode: {
    icon: Baby,
    label: "Kids Mode",
    color: "text-pink-400",
    gradient: "from-pink-500/20 to-rose-500/20",
  },
};

const ComingSoon = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const feature = searchParams.get("feature") || "brand";
  const info = featureMap[feature] ?? featureMap["brand"];
  const Icon = info.icon;

  const [dots, setDots] = useState(".");
  useEffect(() => {
    const id = setInterval(() => setDots((d) => (d.length >= 3 ? "." : d + ".")), 500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 relative overflow-hidden">
      {/* Ambient blobs */}
      <div className={`absolute -top-40 -left-40 w-96 h-96 rounded-full blur-3xl opacity-30 bg-gradient-to-br ${info.gradient}`} />
      <div className={`absolute -bottom-40 -right-40 w-96 h-96 rounded-full blur-3xl opacity-30 bg-gradient-to-tl ${info.gradient}`} />

      {/* Card */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
        {/* Feature icon */}
        <div className={`w-24 h-24 rounded-3xl flex items-center justify-center mb-6 bg-gradient-to-br ${info.gradient} border border-white/10 shadow-2xl`}>
          <Icon size={44} className={info.color} />
        </div>

        {/* Rocket badge */}
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 mb-6 text-xs font-medium text-muted-foreground">
          <Rocket size={13} className="text-primary" />
          Coming Soon{dots}
        </div>

        <h1 className="text-3xl font-bold tracking-tight mb-3">
          {info.label}
        </h1>

        <p className="text-muted-foreground text-sm leading-relaxed mb-10">
          We're working hard to launch <span className={`font-semibold ${info.color}`}>{info.label}</span>. 
          Stay tuned — something amazing is on its way!
        </p>

        {/* Animated progress bar */}
        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden mb-10">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${info.gradient.replace("/20", "")} animate-[shimmer_2s_ease-in-out_infinite]`}
            style={{ width: "60%", animation: "pulse 2s ease-in-out infinite" }}
          />
        </div>

        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Go Back
        </button>
      </div>
    </div>
  );
};

export default ComingSoon;
