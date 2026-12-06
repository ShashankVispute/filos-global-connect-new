import { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Radio } from "lucide-react";
import { postsApi } from "@/services/postsApi";
import { Drop, listActiveDrops } from "@/services/dropsApi";
import { useCurrentProfileId } from "@/hooks/useCurrentProfileId";
import { formatDistanceToNow } from "date-fns";
import PostsSkeleton from "@/components/skeletons/PostsSkeleton";
import Header from "@/components/layout/Header";
import StoryCircle from "@/components/common/StoryCircle";
import PostCard from "@/components/feed/PostCard";
import { useAppState } from "@/hooks/useAppState";
import { useStories } from "@/contexts/StoriesContext";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { filterPostsForKids } from "@/utils/contentFilter";

const AI_CAPTIONS = [
  "Evening kulhad chai & good vibes in Delhi ☕✨",
  "Golden hour glow at India Gate 🌅",
  "Slow mornings with matcha & vinyl 🎧🍵",
  "Lost in the lights tonight 🎶🔥",
];

function getFallbackCaption(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return AI_CAPTIONS[hash % AI_CAPTIONS.length];
}

const Home = () => {
  const nav = useNavigate();
  const [refreshing, setRefreshing] = useState(false);
  const [drops, setDrops] = useState<Drop[]>([]);
  useAppState();
  const { profileId } = useCurrentProfileId();
  const [posts, setPosts] = useState<any[] | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const PAGE = 10;
  const load = useCallback(async (offset: number) => {
    if (!profileId) return;
    const rows = await postsApi.getFeed(profileId, PAGE, offset);
    const mapped = rows.filter((r) => r.postType !== 'clip').map((r) => ({
      id: r.id,
      author: { username: r.author.username, avatar: r.author.avatarUrl, verified: false },
      content: { type: 'image' as const, media: r.mediaUrl ? [r.mediaUrl] : [], caption: r.caption?.trim() || getFallbackCaption(r.id) },
      engagement: { likes: r.likesCount, comments: r.commentsCount, shares: r.sharesCount, isLiked: r.isLiked },
      timestamp: formatDistanceToNow(new Date(r.createdAt), { addSuffix: true }),
      isSaved: r.isSaved, isOwn: r.profileId === profileId,
    }));
    setHasMore(rows.length === PAGE);
    setPosts((prev) => (offset === 0 ? mapped : [...(prev || []), ...mapped.filter((m) => !(prev || []).some((p) => p.id === m.id))]));
  }, [profileId]);
  useEffect(() => { load(0).catch(() => setPosts([])); }, [load]);
  useEffect(() => { listActiveDrops().then((d) => setDrops(d.slice(0, 8))).catch(() => {}); }, []);
  const loadMorePosts = () => load(posts?.length || 0);
  const { userStories } = useStories();
  const { isKidsModeActive } = useKidsMode();

  // Filter posts for kids mode
  const displayPosts = useMemo(() => {
    const list = posts || [];
    if (!isKidsModeActive) return list;
    return filterPostsForKids(list);
  }, [posts, isKidsModeActive]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadMorePosts().finally(() => setRefreshing(false));
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Header />

      {/* Stories + Live Drops Combined Strip */}
      <div className="glass border-b border-border/20 animate-slide-up">
        <div className="flex items-center justify-between px-4 pt-3 pb-1">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Stories &amp; Live Drops
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => nav('/live')}
              className="text-xs font-semibold flex items-center gap-1 text-destructive"
            >
              <Radio size={12} />
              Live
            </button>
            <button
              onClick={() => nav('/drops')}
              className="text-xs text-primary font-semibold"
            >
              See all
            </button>
          </div>
        </div>

        <div className="flex items-start gap-4 px-4 py-3 overflow-x-auto scrollbar-hide">
          {/* 1. Your Story */}
          <StoryCircle isAddStory />

          {/* 2. Live Drop (right beside Your Story) */}
          <button
            onClick={() => nav('/drops/new')}
            className="flex flex-col items-center gap-1.5 shrink-0 group"
          >
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-primary bg-primary/10 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Plus size={22} className="text-primary" />
            </div>
            <span className="text-xs font-medium text-foreground max-w-[68px] truncate">
              Drop it
            </span>
          </button>

          {/* Active Live Drops (if any) */}
          {drops.map((d) => {
            let isWatched = false;
            try {
              const raw = localStorage.getItem('filos_watched_drops');
              isWatched = raw ? (JSON.parse(raw) as string[]).includes(d.id) : false;
            } catch {
              isWatched = false;
            }
            return (
              <button
                key={`drop-${d.id}`}
                onClick={() => nav(`/drops/${d.id}`)}
                className="flex flex-col items-center gap-1.5 shrink-0 group"
              >
                <div
                  className={`relative w-16 h-16 rounded-full p-[2px] group-hover:scale-105 transition-transform ${
                    isWatched
                      ? 'bg-muted-foreground/35'
                      : 'bg-gradient-to-tr from-primary via-fuchsia-500 to-orange-400'
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-foreground">
                    {d.cover_url ? (
                      <img src={d.cover_url} alt={d.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/80 to-foreground" />
                    )}
                  </div>
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded-full bg-primary text-[9px] font-extrabold text-primary-foreground uppercase">
                    Drop
                  </span>
                </div>
                <span className="text-xs font-medium text-muted-foreground max-w-[68px] truncate">
                  {d.title}
                </span>
              </button>
            );
          })}

          {/* 3. Other People's Stories */}
          {userStories.map((userStory, index) => (
            <div
              key={userStory.id}
              className="animate-fade-in shrink-0"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <StoryCircle userId={userStory.id} />
            </div>
          ))}
        </div>
      </div>

      {/* Feed */}
      <main className="px-4 py-6 pb-24 max-w-md mx-auto">
        {refreshing && (
          <div className="flex justify-center py-6">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin shadow-glow"></div>
          </div>
        )}

        {posts === null && <PostsSkeleton />}
        {posts && posts.length === 0 && <p className="text-center text-sm text-muted-foreground py-10">No posts yet. Follow people or share your first post from the Post tab.</p>}
        <div className="space-y-2">
          {displayPosts.map((post, index) => (
            <div
              key={post.id}
              className="animate-fade-in"
              style={{ animationDelay: `${index * 0.15}s` } as React.CSSProperties}
            >
              <PostCard post={post} />
            </div>
          ))}
        </div>

        {/* Load More */}
        {hasMore && !!posts?.length && <div className="flex justify-center py-8">
          <button
            onClick={handleRefresh}
            className="btn-modern px-8 py-3 bg-gradient-primary text-primary-foreground rounded-xl font-semibold shadow-medium hover:shadow-glow hover:scale-105 transition-all duration-300"
          >
            Load More Posts
          </button>
        </div>}
      </main>
    </div>
  );
};

export default Home;