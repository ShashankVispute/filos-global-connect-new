import { useRef, useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import { useAppState } from "@/hooks/useAppState";
import { Heart, MessageCircle, Share2 } from "lucide-react";

const Post = () => {
  const { posts, loadMorePosts, updatePostLike } = useAppState();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [selectedPost, setSelectedPost] = useState<string | null>(null);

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
      <Header title="Post" showNotifications={false} showMessages={false} showGlobal={false} />
      
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto pb-20"
      >
        <div className="max-w-6xl mx-auto px-2 py-2">
          <div className="grid grid-cols-3 gap-1">
            {posts.map((post) => (
              <div 
                key={post.id} 
                className="aspect-square relative overflow-hidden group cursor-pointer"
                onClick={() => setSelectedPost(post.id)}
              >
                <img
                  src={post.content.media[0]}
                  alt={post.content.caption}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
                
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-4">
                  <div className="flex items-center gap-1 text-white">
                    <Heart size={20} fill={post.engagement.isLiked ? "white" : "none"} />
                    <span className="font-semibold">{post.engagement.likes}</span>
                  </div>
                  <div className="flex items-center gap-1 text-white">
                    <MessageCircle size={20} />
                    <span className="font-semibold">{post.engagement.comments}</span>
                  </div>
                  <div className="flex items-center gap-1 text-white">
                    <Share2 size={20} />
                    <span className="font-semibold">{post.engagement.shares}</span>
                  </div>
                </div>
                
                {/* Carousel indicator */}
                {post.content.type === 'carousel' && (
                  <div className="absolute top-2 right-2">
                    <div className="w-6 h-6 bg-black/60 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">▶▶</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Post;
