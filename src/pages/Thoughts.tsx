import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, MessageCircle, Repeat2, Send, MoreHorizontal, Plus, Trash2, Loader2 } from "lucide-react";
import Header from "@/components/layout/Header";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProfileId } from "@/hooks/useCurrentProfileId";
import { postsApi } from "@/services/postsApi";
import { getUserAffinity, recordShareAffinity, scoreContentItem } from "@/services/recommendationEngine";
import CommentsSheet from "@/components/post/CommentsSheet";
import { formatDistanceToNowStrict } from "date-fns";

interface ThoughtItem {
  id: string;
  profileId: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
    gender?: string | null;
  };
  content: string;
  tags: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  isReposted: boolean;
  isFollowing: boolean;
  createdAt: string;
}

type FeedTab = "foryou" | "following";
const sb = supabase as any;

const extractTags = (content: string): string[] => {
  const matches = content.match(/#[a-zA-Z0-9_]+/g) || [];
  return Array.from(new Set(matches.map((t) => t.toLowerCase())));
};

const Thoughts = ({ embedded = false }: { embedded?: boolean }) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isKidsModeActive } = useKidsMode();
  const { profileId } = useCurrentProfileId();

  const [tab, setTab] = useState<FeedTab>("foryou");
  const [thoughts, setThoughts] = useState<ThoughtItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [meProfile, setMeProfile] = useState<{ display_name: string; username: string; avatar_url: string | null } | null>(null);

  const [composeOpen, setComposeOpen] = useState(false);
  const [newThought, setNewThought] = useState("");
  const [posting, setPosting] = useState(false);
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);

  const [replyPostId, setReplyPostId] = useState<string | null>(null);
  const [repostedIds, setRepostedIds] = useState<Set<string>>(new Set());

  const loadThoughts = useCallback(async () => {
    setLoading(true);
    try {
      const [postsRes, likesRes, followsRes, interestsRes, meRes] = await Promise.all([
        sb
          .from("posts")
          .select("id, profile_id, caption, tags, likes_count, comments_count, shares_count, created_at, profiles!posts_profile_id_fkey(id, username, display_name, avatar_url, gender)")
          .eq("post_type", "thought")
          .order("created_at", { ascending: false })
          .limit(60),
        profileId ? sb.from("post_likes").select("post_id").eq("profile_id", profileId) : Promise.resolve({ data: [] }),
        profileId ? sb.from("profile_follows").select("following_profile_id").eq("follower_profile_id", profileId) : Promise.resolve({ data: [] }),
        profileId ? sb.from("profile_interests").select("interest_key").eq("profile_id", profileId) : Promise.resolve({ data: [] }),
        profileId ? supabase.from("profiles").select("username, display_name, avatar_url, gender").eq("id", profileId).maybeSingle() : Promise.resolve({ data: null }),
      ]);

      if (meRes.data) setMeProfile(meRes.data);

      const likedIds = new Set<string>((likesRes.data || []).map((l: any) => l.post_id));
      const followingIds = new Set<string>((followsRes.data || []).map((f: any) => f.following_profile_id));
      const interests = (interestsRes.data || []).map((i: any) => String(i.interest_key || "").toLowerCase());
      const rows: any[] = postsRes.data || [];

      const likedCreatorIds = new Set<string>(rows.filter((r) => likedIds.has(r.id)).map((r) => r.profile_id));
      const ctx = {
        profileId: profileId || "",
        userGender: (meRes.data as any)?.gender ?? null,
        interests,
        likedCreatorIds,
        followingIds,
        affinity: getUserAffinity(profileId || ""),
      };

      const mapped: ThoughtItem[] = rows.map((r) => ({
        id: r.id,
        profileId: r.profile_id,
        author: {
          id: r.profiles?.id || r.profile_id,
          username: r.profiles?.username || "user",
          displayName: r.profiles?.display_name || r.profiles?.username || "User",
          avatar: r.profiles?.avatar_url || "/placeholder.svg",
          gender: r.profiles?.gender ?? null,
        },
        content: r.caption || "",
        tags: r.tags || [],
        likesCount: r.likes_count || 0,
        commentsCount: r.comments_count || 0,
        sharesCount: r.shares_count || 0,
        isLiked: likedIds.has(r.id),
        isReposted: repostedIds.has(r.id),
        isFollowing: followingIds.has(r.profile_id),
        createdAt: r.created_at,
      }));

      mapped.sort((a, b) =>
        scoreContentItem(
          { id: b.id, profileId: b.profileId, caption: b.content, tags: b.tags, likesCount: b.likesCount, commentsCount: b.commentsCount, sharesCount: b.sharesCount, createdAt: b.createdAt, authorGender: b.author.gender },
          ctx
        ) -
        scoreContentItem(
          { id: a.id, profileId: a.profileId, caption: a.content, tags: a.tags, likesCount: a.likesCount, commentsCount: a.commentsCount, sharesCount: a.sharesCount, createdAt: a.createdAt, authorGender: a.author.gender },
          ctx
        )
      );

      setThoughts(mapped);
    } catch {
      toast({ title: "Could not load thoughts", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [profileId, repostedIds, toast]);

  useEffect(() => {
    loadThoughts();
  }, [loadThoughts]);

  const displayThoughts = useMemo(() => {
    let list = thoughts;
    if (isKidsModeActive) {
      list = list.filter((t) => isContentSafeForKids(t.content));
    }
    if (tab === "following") {
      list = list.filter((t) => t.isFollowing || t.profileId === profileId);
    }
    if (activeHashtag) {
      const q = activeHashtag.toLowerCase();
      list = list.filter((t) => t.tags.some((tag) => tag.toLowerCase() === q) || t.content.toLowerCase().includes(q));
    }
    return list;
  }, [thoughts, isKidsModeActive, tab, profileId, activeHashtag]);

  const handlePost = async (textToPost?: string) => {
    const content = (textToPost ?? newThought).trim();
    if (!content || !profileId || posting) return;

    setPosting(true);
    try {
      const tags = extractTags(content);
      const { data, error } = await sb
        .from("posts")
        .insert({
          profile_id: profileId,
          post_type: "thought",
          caption: content,
          tags,
        })
        .select("id, profile_id, caption, tags, likes_count, comments_count, shares_count, created_at")
        .single();

      if (error) throw error;

      const created: ThoughtItem = {
        id: data.id,
        profileId: data.profile_id,
        author: {
          id: profileId,
          username: meProfile?.username || "you",
          displayName: meProfile?.display_name || "You",
          avatar: meProfile?.avatar_url || "/placeholder.svg",
        },
        content: data.caption || "",
        tags: data.tags || [],
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        isLiked: false,
        isReposted: false,
        isFollowing: true,
        createdAt: data.created_at,
      };

      setThoughts((prev) => [created, ...prev]);
      setNewThought("");
      setComposeOpen(false);
      toast({ title: "Posted!", description: "Your thought is live." });
    } catch (err: any) {
      toast({ title: "Post failed", description: err?.message || "Try again", variant: "destructive" });
    } finally {
      setPosting(false);
    }
  };

  const toggleLike = async (thought: ThoughtItem) => {
    if (!profileId) return;
    const was = thought.isLiked;
    setThoughts((prev) =>
      prev.map((t) =>
        t.id === thought.id
          ? { ...t, isLiked: !was, likesCount: Math.max(0, t.likesCount + (was ? -1 : 1)) }
          : t
      )
    );
    try {
      await postsApi.toggleLike(thought.id, profileId, was);
    } catch {
      setThoughts((prev) => prev.map((t) => (t.id === thought.id ? thought : t)));
    }
  };

  const toggleRepost = async (thought: ThoughtItem) => {
    const was = thought.isReposted;
    setRepostedIds((prev) => {
      const next = new Set(prev);
      if (was) next.delete(thought.id);
      else next.add(thought.id);
      return next;
    });
    setThoughts((prev) =>
      prev.map((t) =>
        t.id === thought.id
          ? { ...t, isReposted: !was, sharesCount: Math.max(0, t.sharesCount + (was ? -1 : 1)) }
          : t
      )
    );
    if (!was && profileId) {
      recordShareAffinity(profileId, thought.tags, thought.content);
      toast({ title: "Reposted to your activity" });
    }
  };

  const handleShare = async (thought: ThoughtItem) => {
    const url = `${window.location.origin}/creator/${thought.profileId}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `@${thought.author.username}`, text: thought.content, url });
      } else {
        await navigator.clipboard.writeText(`${thought.content}\n\n— @${thought.author.username} (${url})`);
        toast({ title: "Copied to clipboard" });
      }
      if (profileId) recordShareAffinity(profileId, thought.tags, thought.content);
    } catch {
      // cancelled
    }
  };

  const handleDelete = async (id: string) => {
    setThoughts((prev) => prev.filter((t) => t.id !== id));
    const { error } = await sb.from("posts").delete().eq("id", id);
    if (error) {
      toast({ title: "Could not delete", variant: "destructive" });
      loadThoughts();
    } else {
      toast({ title: "Thought deleted" });
    }
  };

  const renderRichText = (text: string) => {
    const parts = text.split(/(#[a-zA-Z0-9_]+|@[a-zA-Z0-9_]+)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("#")) {
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => { e.stopPropagation(); setActiveHashtag(part); }}
            className="text-primary font-medium hover:underline"
          >
            {part}
          </button>
        );
      }
      if (part.startsWith("@")) {
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => { e.stopPropagation(); navigate(`/profile/${part.slice(1).toLowerCase()}`); }}
            className="text-primary font-medium hover:underline"
          >
            {part}
          </button>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {!embedded && <Header />}

      {/* Threads-style Sticky Top Tabs (For you | Following) */}
      <div className="sticky top-0 z-20 bg-background/90 backdrop-blur-md border-b border-border/60">
        <div className="max-w-lg mx-auto grid grid-cols-2">
          {(["foryou", "following"] as FeedTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "py-3 text-sm font-semibold relative transition-colors",
                tab === t ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t === "foryou" ? "For you" : "Following"}
              {tab === t && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-0.5 rounded-full bg-foreground" />
              )}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-lg mx-auto">
        {activeHashtag && (
          <div className="px-4 py-2 bg-secondary/40 border-b border-border/50 flex items-center justify-between text-xs">
            <span>
              Filtering by <strong className="text-primary">{activeHashtag}</strong>
            </span>
            <button type="button" onClick={() => setActiveHashtag(null)} className="text-muted-foreground hover:text-foreground font-semibold">
              Clear
            </button>
          </div>
        )}

        {/* Inline "Start a thread..." Row */}
        {profileId && (
          <div
            onClick={() => setComposeOpen(true)}
            className="px-4 py-3.5 border-b border-border/60 flex items-center gap-3 cursor-pointer hover:bg-secondary/25 transition-colors"
          >
            <img
              src={meProfile?.avatar_url || "/placeholder.svg"}
              alt={meProfile?.username || "You"}
              className="w-9 h-9 rounded-full object-cover shrink-0 bg-muted"
            />
            <span className="flex-1 text-sm text-muted-foreground">Start a thought...</span>
            <Button type="button" size="sm" variant="secondary" className="rounded-full h-8 px-4 text-xs font-semibold">
              Post
            </Button>
          </div>
        )}

        {/* Threads-style Feed */}
        {loading ? (
          <div className="py-12 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : displayThoughts.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">
              {tab === "following" ? "No thoughts from people you follow yet" : "No thoughts yet"}
            </p>
            <p className="text-xs text-muted-foreground">
              Tap the + button to share what&apos;s on your mind.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {displayThoughts.map((thought) => {
              let relTime = "now";
              try {
                relTime = formatDistanceToNowStrict(new Date(thought.createdAt), { addSuffix: false })
                  .replace(" seconds", "s").replace(" second", "s")
                  .replace(" minutes", "m").replace(" minute", "m")
                  .replace(" hours", "h").replace(" hour", "h")
                  .replace(" days", "d").replace(" day", "d");
              } catch {
                // ignore
              }

              return (
                <article key={thought.id} className="px-4 py-3.5 flex gap-3 hover:bg-secondary/15 transition-colors">
                  {/* Left Column: Avatar + Thread Line */}
                  <div className="flex flex-col items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/creator/${thought.author.id}`)}
                      className="rounded-full overflow-hidden hover:opacity-90"
                    >
                      <img
                        src={thought.author.avatar}
                        alt={thought.author.username}
                        className="w-9 h-9 rounded-full object-cover bg-muted"
                        onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
                      />
                    </button>
                    {thought.commentsCount > 0 && (
                      <div className="w-0.5 flex-1 bg-border/70 mt-2 rounded-full min-h-[16px]" />
                    )}
                  </div>

                  {/* Right Column: Header, Body, Actions */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/creator/${thought.author.id}`)}
                        className="flex items-center gap-1.5 min-w-0 text-left group"
                      >
                        <span className="text-sm font-bold text-foreground truncate group-hover:underline">
                          {thought.author.displayName}
                        </span>
                        <span className="text-xs text-muted-foreground truncate">
                          @{thought.author.username}
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs text-muted-foreground">{relTime}</span>
                        {thought.profileId === profileId && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button type="button" className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary">
                                <MoreHorizontal size={15} />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleDelete(thought.id)} className="text-destructive focus:text-destructive">
                                <Trash2 size={14} className="mr-2" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words">
                      {renderRichText(thought.content)}
                    </p>

                    {/* Action Row: Heart, Reply, Repost, Share */}
                    <div className="flex items-center gap-5 pt-1 text-muted-foreground">
                      <button
                        type="button"
                        onClick={() => toggleLike(thought)}
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs transition-colors hover:text-rose-500",
                          thought.isLiked && "text-rose-500 font-semibold"
                        )}
                      >
                        <Heart size={16} className={thought.isLiked ? "fill-rose-500" : ""} />
                        {thought.likesCount > 0 && <span>{thought.likesCount}</span>}
                      </button>

                      <button
                        type="button"
                        onClick={() => setReplyPostId(thought.id)}
                        className="inline-flex items-center gap-1.5 text-xs hover:text-foreground transition-colors"
                      >
                        <MessageCircle size={16} />
                        {thought.commentsCount > 0 && <span>{thought.commentsCount}</span>}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleRepost(thought)}
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs transition-colors hover:text-emerald-500",
                          thought.isReposted && "text-emerald-500 font-semibold"
                        )}
                      >
                        <Repeat2 size={16} />
                        {thought.sharesCount > 0 && <span>{thought.sharesCount}</span>}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShare(thought)}
                        className="inline-flex items-center gap-1.5 text-xs hover:text-foreground transition-colors"
                        aria-label="Share thought"
                      >
                        <Send size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Floating + Compose Button */}
      {profileId && (
        <button
          type="button"
          onClick={() => setComposeOpen(true)}
          aria-label="New thought"
          className="fixed right-5 bottom-24 z-30 w-13 h-13 p-3.5 rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-105 active:scale-95 transition-transform"
        >
          <Plus size={22} />
        </button>
      )}

      {/* Compose Thought Dialog */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-center text-sm font-bold">New thought</DialogTitle>
          </DialogHeader>
          <div className="flex gap-3 pt-1">
            <img
              src={meProfile?.avatar_url || "/placeholder.svg"}
              alt={meProfile?.username || "You"}
              className="w-9 h-9 rounded-full object-cover shrink-0 bg-muted"
            />
            <div className="flex-1 space-y-3">
              <p className="text-xs font-semibold text-foreground">
                @{meProfile?.username || "you"}
              </p>
              <textarea
                autoFocus
                rows={4}
                maxLength={500}
                value={newThought}
                onChange={(e) => setNewThought(e.target.value)}
                placeholder="What's on your mind? Add #tags or @mentions..."
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground resize-none outline-none"
              />
              <div className="flex items-center justify-between pt-2 border-t border-border/50">
                <span className="text-[11px] text-muted-foreground">{newThought.length}/500</span>
                <Button
                  type="button"
                  size="sm"
                  disabled={!newThought.trim() || posting}
                  onClick={() => handlePost()}
                  className="rounded-full px-5 font-semibold"
                >
                  {posting ? <Loader2 size={14} className="animate-spin" /> : "Post"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Thread Replies Sheet */}
      {replyPostId && (
        <CommentsSheet
          open={!!replyPostId}
          onOpenChange={(o) => { if (!o) setReplyPostId(null); }}
          postId={replyPostId}
          onCountChange={(count) => {
            setThoughts((prev) =>
              prev.map((t) => (t.id === replyPostId ? { ...t, commentsCount: count } : t))
            );
          }}
        />
      )}
    </div>
  );
};

export default Thoughts;
