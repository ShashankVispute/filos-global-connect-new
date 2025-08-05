import { useState } from "react";
import Header from "@/components/layout/Header";
import StoryCircle from "@/components/common/StoryCircle";
import PostCard from "@/components/feed/PostCard";
import { mockStories, mockPosts } from "@/data/mockData";

const Home = () => {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Stories Section */}
      <div className="bg-card border-b border-border">
        <div className="flex gap-4 px-4 py-3 overflow-x-auto scrollbar-hide">
          <StoryCircle isAddStory />
          {mockStories.map((story) => (
            <StoryCircle key={story.id} story={story} />
          ))}
        </div>
      </div>

      {/* Feed */}
      <main className="px-4 py-4 pb-20 max-w-md mx-auto">
        {refreshing && (
          <div className="flex justify-center py-4">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
        
        <div className="space-y-0">
          {mockPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>

        {/* Load More */}
        <div className="flex justify-center py-8">
          <button 
            onClick={handleRefresh}
            className="px-6 py-2 bg-gradient-primary text-primary-foreground rounded-full font-medium shadow-cultural hover:shadow-elevated transition-all duration-300"
          >
            Load More Posts
          </button>
        </div>
      </main>
    </div>
  );
};

export default Home;