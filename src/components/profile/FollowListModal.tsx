import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Search, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { clipsApi } from "@/services/clipsApi";
import { toast } from "sonner";

export type FollowTab = "followers" | "following";

interface FollowUser {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
}

interface FollowListModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetProfileId: string;
  currentProfileId?: string;
  username?: string;
  initialTab?: FollowTab;
  onCountsChange?: () => void;
}

const sb = supabase as any;

const FollowListModal = ({
  open,
  onOpenChange,
  targetProfileId,
  currentProfileId,
  username,
  initialTab = "followers",
  onCountsChange,
}: FollowListModalProps) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<FollowTab>(initialTab);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [followers, setFollowers] = useState<FollowUser[]>([]);
  const [following, setFollowing] = useState<FollowUser[]>([]);
  const [myFollowingIds, setMyFollowingIds] = useState<Set<string>>(new Set());

  const isOwnProfile = !!currentProfileId && currentProfileId === targetProfileId;

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setQuery("");
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open || !targetProfileId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const [followersRows, followingRows, myRows] = await Promise.all([
          sb.from("profile_follows").select("follower_profile_id").eq("following_profile_id", targetProfileId),
          sb.from("profile_follows").select("following_profile_id").eq("follower_profile_id", targetProfileId),
          currentProfileId
            ? sb.from("profile_follows").select("following_profile_id").eq("follower_profile_id", currentProfileId)
            : Promise.resolve({ data: [] }),
        ]);

        const followerIds = (followersRows.data || []).map((r: any) => r.follower_profile_id).filter(Boolean);
        const followingIds = (followingRows.data || []).map((r: any) => r.following_profile_id).filter(Boolean);
        const allIds = Array.from(new Set([...followerIds, ...followingIds]));

        let profileMap: Record<string, FollowUser> = {};
        if (allIds.length > 0) {
          const { data: profs } = await supabase
            .from("profiles")
            .select("id, username, display_name, avatar_url")
            .in("id", allIds);
          profileMap = Object.fromEntries((profs || []).map((p: any) => [p.id, p]));
        }

        if (!cancelled) {
          setFollowers(followerIds.map((id: string) => profileMap[id]).filter(Boolean));
          setFollowing(followingIds.map((id: string) => profileMap[id]).filter(Boolean));
          setMyFollowingIds(new Set((myRows.data || []).map((r: any) => r.following_profile_id)));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [open, targetProfileId, currentProfileId]);

  const activeList = tab === "followers" ? followers : following;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeList;
    return activeList.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.display_name.toLowerCase().includes(q)
    );
  }, [activeList, query]);

  const handleToggleFollow = async (targetUser: FollowUser) => {
    if (!currentProfileId || currentProfileId === targetUser.id) return;
    const wasFollowing = myFollowingIds.has(targetUser.id);
    setMyFollowingIds((prev) => {
      const next = new Set(prev);
      if (wasFollowing) next.delete(targetUser.id);
      else next.add(targetUser.id);
      return next;
    });
    if (isOwnProfile && tab === "following" && wasFollowing) {
      setFollowing((prev) => prev.filter((u) => u.id !== targetUser.id));
    }
    try {
      await clipsApi.toggleFollow(currentProfileId, targetUser.id, wasFollowing);
      onCountsChange?.();
    } catch {
      toast.error("Could not update follow status");
    }
  };

  const handleRemoveFollower = async (followerId: string) => {
    if (!isOwnProfile) return;
    setFollowers((prev) => prev.filter((u) => u.id !== followerId));
    try {
      await sb
        .from("profile_follows")
        .delete()
        .eq("follower_profile_id", followerId)
        .eq("following_profile_id", targetProfileId);
      onCountsChange?.();
      toast.success("Follower removed");
    } catch {
      toast.error("Could not remove follower");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[82vh] flex flex-col p-0 gap-0 rounded-2xl overflow-hidden">
        <DialogHeader className="px-5 pt-4 pb-3 border-b border-border/60 shrink-0">
          <DialogTitle className="text-center text-sm font-bold">
            {username ? `@${username}` : "Connections"}
          </DialogTitle>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-secondary/60 mt-2">
            {(["followers", "following"] as FollowTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                  tab === t
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t} ({t === "followers" ? followers.length : following.length})
              </button>
            ))}
          </div>
        </DialogHeader>

        <div className="p-3 border-b border-border/40 shrink-0">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${tab}...`}
              className="pl-8 h-9 rounded-xl bg-secondary/50 border-0 text-sm"
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1.5">
          {loading ? (
            <div className="py-10 flex items-center justify-center">
              <Loader2 size={20} className="animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground space-y-2">
              <Users size={28} className="mx-auto opacity-30" />
              <p>{query.trim() ? `No ${tab} match "${query.trim()}"` : `No ${tab} yet`}</p>
            </div>
          ) : (
            filtered.map((u) => {
              const isMe = u.id === currentProfileId;
              const isFollowed = myFollowingIds.has(u.id);
              return (
                <div
                  key={u.id}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      navigate(`/creator/${u.id}`);
                    }}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    <img
                      src={u.avatar_url || "/placeholder.svg"}
                      alt={u.display_name}
                      className="w-10 h-10 rounded-full object-cover shrink-0 bg-muted"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{u.display_name}</p>
                      <p className="text-xs text-muted-foreground truncate">@{u.username}</p>
                    </div>
                  </button>

                  {!isMe && currentProfileId && (
                    isOwnProfile && tab === "followers" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-xl text-xs"
                        onClick={() => handleRemoveFollower(u.id)}
                      >
                        Remove
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant={isFollowed ? "outline" : "default"}
                        size="sm"
                        className="h-8 rounded-xl text-xs"
                        onClick={() => handleToggleFollow(u)}
                      >
                        {isFollowed ? "Following" : "Follow"}
                      </Button>
                    )
                  )}
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FollowListModal;
