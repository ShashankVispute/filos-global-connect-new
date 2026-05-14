import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { Eye, Heart, MessageCircle, Share2, Bookmark, TrendingUp } from "lucide-react";

interface Stats {
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  boosted: boolean;
  boostImpressions: number;
}

const sb = supabase as any;

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  postId: string;
}

export default function PostAnalyticsModal({ open, onOpenChange, postId }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    if (!open) return;
    (async () => {
      const [{ data: post }, { count: saves }, { data: boosts }] = await Promise.all([
        sb.from("posts").select("views_count,likes_count,comments_count,shares_count").eq("id", postId).single(),
        sb.from("post_saves").select("*", { count: "exact", head: true }).eq("post_id", postId),
        sb.from("post_boosts").select("impressions,status").eq("post_id", postId),
      ]);
      const activeBoosts = (boosts || []).filter((b: any) => b.status === "active");
      setStats({
        views: post?.views_count || 0,
        likes: post?.likes_count || 0,
        comments: post?.comments_count || 0,
        shares: post?.shares_count || 0,
        saves: saves || 0,
        boosted: activeBoosts.length > 0,
        boostImpressions: (boosts || []).reduce((s: number, b: any) => s + (b.impressions || 0), 0),
      });
    })();
  }, [open, postId]);

  const Card = ({ icon: Icon, label, value, color }: any) => (
    <div className="bg-muted/40 rounded-xl p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${color}`}>
        <Icon size={18} />
      </div>
      <div>
        <div className="text-xl font-bold">{value.toLocaleString()}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp size={18} className="text-primary" /> Post Insights
          </DialogTitle>
        </DialogHeader>
        {!stats ? (
          <div className="py-8 text-center text-muted-foreground text-sm">Loading…</div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Card icon={Eye} label="Views" value={stats.views} color="bg-blue-500/10 text-blue-500" />
              <Card icon={Heart} label="Likes" value={stats.likes} color="bg-red-500/10 text-red-500" />
              <Card icon={MessageCircle} label="Comments" value={stats.comments} color="bg-green-500/10 text-green-500" />
              <Card icon={Share2} label="Shares" value={stats.shares} color="bg-purple-500/10 text-purple-500" />
              <Card icon={Bookmark} label="Saves" value={stats.saves} color="bg-amber-500/10 text-amber-500" />
              <Card icon={TrendingUp} label="Boost Reach" value={stats.boostImpressions} color="bg-primary/10 text-primary" />
            </div>
            {stats.boosted && (
              <div className="text-xs text-center text-primary bg-primary/10 rounded-lg py-2">
                ⚡ This post is currently boosted
              </div>
            )}
            <div className="text-xs text-muted-foreground text-center">
              Engagement rate:{" "}
              {stats.views > 0
                ? (((stats.likes + stats.comments + stats.shares) / stats.views) * 100).toFixed(1)
                : "0.0"}
              %
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
