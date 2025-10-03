import { useRef, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import Header from "@/components/layout/Header";
import PostCard from "@/components/feed/PostCard";
import { useAppState } from "@/hooks/useAppState";

const Snap = () => {
  const { posts, loadMorePosts } = useAppState();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (!scrollContainerRef.current) return;
      
      const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
      
      // Load more posts when near bottom
      if (scrollHeight - scrollTop - clientHeight < 100) {
        loadMorePosts();
      }
    };

    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, [loadMorePosts]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header title="Public Feed" showNotifications={false} showMessages={false} showGlobal={false} />
      
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto pb-20"
      >
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          
          <div className="flex justify-center py-8">
            <button
              onClick={loadMorePosts}
              className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-full hover:bg-primary/90 transition-colors"
            >
              <RefreshCw size={16} />
              Load More Posts
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Snap;
