import { useState, useMemo } from "react";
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
  const { posts, loadMorePosts } = useAppState();
  const { userStories } = useStories();
  const { isKidsModeActive } = useKidsMode();

  // Filter posts for kids mode
  const displayPosts = useMemo(() => {
    if (!isKidsModeActive) return posts;
    return filterPostsForKids(posts);
  }, [posts, isKidsModeActive]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadMorePosts();
    setTimeout(() => setRefreshing(false), 1000);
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
        <div className="flex justify-center py-8">
          <button 
            onClick={handleRefresh}
            className="btn-modern px-8 py-3 bg-gradient-primary text-primary-foreground rounded-xl font-semibold shadow-medium hover:shadow-glow hover:scale-105 transition-all duration-300"
          >
            Load More Posts
          </button>
        </div>
      </main>
    </div>
  );
};

export default Home;