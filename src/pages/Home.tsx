import { useState, useMemo, useEffect, useCallback } from "react";
import { postsApi } from "@/services/postsApi";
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
import DropsStrip from "@/components/drops/DropsStrip";

const Home = () => {
  const [refreshing, setRefreshing] = useState(false);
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
      content: { type: 'image' as const, media: r.mediaUrl ? [r.mediaUrl] : [], caption: r.caption },
      engagement: { likes: r.likesCount, comments: r.commentsCount, shares: r.sharesCount, isLiked: r.isLiked },
      timestamp: formatDistanceToNow(new Date(r.createdAt), { addSuffix: true }),
      isSaved: r.isSaved, isOwn: r.profileId === profileId,
    }));
    setHasMore(rows.length === PAGE);
    setPosts((prev) => (offset === 0 ? mapped : [...(prev || []), ...mapped.filter((m) => !(prev || []).some((p) => p.id === m.id))]));
  }, [profileId]);
  useEffect(() => { load(0).catch(() => setPosts([])); }, [load]);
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
      
      {/* Stories Section */}
      <div className="glass border-b border-border/20 animate-slide-up">
        <div className="flex gap-4 px-4 py-4 overflow-x-auto scrollbar-hide">
          <StoryCircle isAddStory />
          {userStories.map((userStory, index) => (
            <div
              key={userStory.id}
              className="animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <StoryCircle userId={userStory.id} />
            </div>
          ))}
        </div>
      </div>

      <DropsStrip />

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