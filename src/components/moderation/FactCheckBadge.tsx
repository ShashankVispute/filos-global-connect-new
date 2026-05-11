import { useEffect, useState } from "react";
import { ShieldCheck, ShieldAlert, ShieldX, ShieldQuestion, Loader2, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { getFactCheck, runFactCheck, type FactCheck, type FactVerdict } from "@/services/factCheckApi";

const STYLES: Record<FactVerdict, { label: string; cls: string; Icon: any }> = {
  verified:     { label: "AI Verified",   cls: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30", Icon: ShieldCheck },
  suspicious:   { label: "Suspicious",    cls: "bg-amber-500/10 text-amber-600 border-amber-500/30",     Icon: ShieldAlert },
  false:        { label: "Likely False",  cls: "bg-red-500/10 text-red-600 border-red-500/30",           Icon: ShieldX },
  unverifiable: { label: "Opinion",       cls: "bg-muted text-muted-foreground border-border",            Icon: ShieldQuestion },
};

interface Props {
  postId: string;
  text: string;
  mediaUrl?: string;
  className?: string;
}

const FactCheckBadge = ({ postId, text, mediaUrl, className }: Props) => {
  const [fc, setFc] = useState<FactCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    getFactCheck(postId).then(r => { if (!cancel) { setFc(r); setLoading(false); } });
    return () => { cancel = true; };
  }, [postId]);

  const run = async () => {
    setRunning(true);
    try {
      const r = await runFactCheck(postId, text, mediaUrl);
      if (r) { setFc(r); setOpen(true); }
    } catch (e: any) {
      toast.error(e?.message || "Fact-check failed");
    } finally { setRunning(false); }
  };

  if (loading) return null;

  if (!fc) {
    if (!text?.trim() && !mediaUrl) return null;
    return (
      <button
        onClick={run}
        disabled={running}
        className={cn("inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border border-border hover:bg-muted transition", className)}
      >
        {running ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
        AI fact-check
      </button>
    );
  }

  const s = STYLES[fc.verdict];
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cn("inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border", s.cls, className)}
      >
        <s.Icon size={12} />
        {s.label}
        <span className="opacity-60">· {Math.round((fc.confidence || 0) * 100)}%</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><s.Icon size={18} /> {s.label}</DialogTitle>
            <DialogDescription>AI confidence: {Math.round((fc.confidence || 0) * 100)}%</DialogDescription>
          </DialogHeader>
          <div className="text-sm leading-relaxed whitespace-pre-wrap">{fc.reasoning}</div>
          {fc.sources?.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-semibold text-muted-foreground mb-1">Sources</p>
              <ul className="text-xs space-y-1">
                {fc.sources.map((src, i) => (
                  <li key={i} className="text-muted-foreground break-all">• {src}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex justify-between items-center pt-2">
            <p className="text-[10px] text-muted-foreground">AI assessments may be inaccurate.</p>
            <Button size="sm" variant="outline" onClick={run} disabled={running}>
              {running ? <Loader2 size={14} className="animate-spin" /> : "Re-check"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FactCheckBadge;