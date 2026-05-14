import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProfileId } from "@/hooks/useCurrentProfileId";
import { toast } from "sonner";
import { Rocket, Sparkles } from "lucide-react";

const sb = supabase as any;

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  postId: string;
}

export default function BoostPostModal({ open, onOpenChange, postId }: Props) {
  const { profileId } = useCurrentProfileId();
  const [budget, setBudget] = useState(20);
  const [days, setDays] = useState(3);
  const [audience, setAudience] = useState("followers_similar");
  const [submitting, setSubmitting] = useState(false);

  // 1 USD ≈ 250 estimated impressions, scaled by duration
  const estimatedReach = Math.round(budget * 250 * Math.sqrt(days));

  const submit = async () => {
    if (!profileId) {
      toast.error("Sign in to boost");
      return;
    }
    setSubmitting(true);
    const endsAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    const { error } = await sb.from("post_boosts").insert({
      post_id: postId,
      profile_id: profileId,
      budget,
      duration_days: days,
      target_audience: audience,
      ends_at: endsAt,
      estimated_reach: estimatedReach,
      status: "active",
      payment_status: "paid_mock",
    });
    setSubmitting(false);
    if (error) {
      toast.error("Boost failed");
      return;
    }
    toast.success("🚀 Post boosted!", { description: `Estimated reach: ${estimatedReach.toLocaleString()}` });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket size={18} className="text-primary" /> Boost This Post
          </DialogTitle>
          <DialogDescription>Reach more people beyond your followers.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 pt-2">
          <div>
            <div className="flex justify-between mb-2">
              <Label>Budget</Label>
              <span className="font-bold text-primary">${budget}</span>
            </div>
            <Slider value={[budget]} onValueChange={(v) => setBudget(v[0])} min={5} max={500} step={5} />
          </div>
          <div>
            <div className="flex justify-between mb-2">
              <Label>Duration</Label>
              <span className="font-bold text-primary">{days} day{days !== 1 ? "s" : ""}</span>
            </div>
            <Slider value={[days]} onValueChange={(v) => setDays(v[0])} min={1} max={14} step={1} />
          </div>
          <div>
            <Label>Target Audience</Label>
            <Select value={audience} onValueChange={setAudience}>
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="followers_similar">People similar to your followers</SelectItem>
                <SelectItem value="local">Local community</SelectItem>
                <SelectItem value="interests">Based on interests</SelectItem>
                <SelectItem value="global">Global reach</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-center gap-3">
            <Sparkles className="text-primary" size={20} />
            <div>
              <div className="text-sm font-semibold">Estimated reach</div>
              <div className="text-xl font-bold text-primary">{estimatedReach.toLocaleString()} people</div>
            </div>
          </div>
          <div className="text-[11px] text-muted-foreground text-center">
            Demo mode — no real charges. Real payments coming soon.
          </div>
          <Button className="w-full" onClick={submit} disabled={submitting}>
            {submitting ? "Boosting…" : `Boost for $${budget}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
