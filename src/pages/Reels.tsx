import { useState, useRef, useEffect } from "react";
import { Heart, MessageCircle, Share, Music, MoreHorizontal, ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Reel {
  id: string;
  author: {
    username: string;
    avatar: string;
    verified?: boolean;
  };
  video: string;
  thumbnail: string;
  caption: string;
  tags: string[];
  music: {
    title: string;
    artist: string;
  };
  engagement: {
    likes: number;
    comments: number;
    shares: number;
    isLiked: boolean;
  };
  timestamp: string;
}

const mockReels: Reel[] = [
  {
    id: "reel_1",
    author: {
      username: "dance_queen_maya",
      avatar: "https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    video: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=700&fit=crop",
    thumbnail: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=700&fit=crop",
    caption: "Traditional Bharatanatyam fusion with modern beats! 💃✨",
    tags: ["#Bharatanatyam", "#Dance", "#Culture", "#India", "#Fusion"],
    music: {
      title: "Classical Fusion Beat",
      artist: "DJ Priya"
    },
    engagement: {
      likes: 12400,
      comments: 892,
      shares: 245,
      isLiked: false
    },
    timestamp: "2h"
  },
  {
    id: "reel_2", 
    author: {
      username: "chef_arjun",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    video: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=700&fit=crop",
    thumbnail: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=700&fit=crop",
    caption: "30-second dal makhani recipe that'll blow your mind! 🍛",
    tags: ["#Cooking", "#Recipe", "#DalMakhani", "#IndianFood", "#QuickRecipe"],
    music: {
      title: "Cooking Vibes",
      artist: "Kitchen Beats"
    },
    engagement: {
      likes: 8900,
      comments: 567,
      shares: 123,
      isLiked: true
    },
    timestamp: "4h"
  },
  {
    id: "reel_3",
    author: {
      username: "travel_nomad_raj",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    video: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=700&fit=crop",
    thumbnail: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=700&fit=crop",
    caption: "Sunrise at Taj Mahal hits different when you're alone 🌅",
    tags: ["#TajMahal", "#Sunrise", "#Travel", "#Agra", "#India", "#Heritage"],
    music: {
      title: "Morning Raag",
      artist: "Sitar Strings"
    },
    engagement: {
      likes: 15600,
      comments: 1200,
      shares: 890,
      isLiked: false
    },
    timestamp: "6h"
  }
];

const Reels = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      
      const container = containerRef.current;
      const scrollTop = container.scrollTop;
      const windowHeight = container.clientHeight;
      const index = Math.round(scrollTop / windowHeight);
      
      if (index !== currentIndex && index >= 0 && index < mockReels.length) {
        setCurrentIndex(index);
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, [currentIndex]);

  useEffect(() => {
    // Pause all videos except current
    videoRefs.current.forEach((video, index) => {
      if (video) {
        if (index === currentIndex && isPlaying) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    });
  }, [currentIndex, isPlaying]);

  const scrollToReel = (direction: 'up' | 'down') => {
    if (!containerRef.current) return;
    
    const newIndex = direction === 'up' 
      ? Math.max(0, currentIndex - 1)
      : Math.min(mockReels.length - 1, currentIndex + 1);
    
    containerRef.current.scrollTo({
      top: newIndex * containerRef.current.clientHeight,
      behavior: 'smooth'
    });
  };

  const toggleLike = (reelId: string) => {
    // Toggle like functionality
  };

  return (
    <div className="fixed inset-0 bg-black">
      {/* Navigation Controls */}
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
        <h1 className="text-white font-bold text-xl">Reels</h1>
        <button className="p-2 bg-black/30 rounded-full backdrop-blur-sm">
          <MoreHorizontal size={20} className="text-white" />
        </button>
      </div>

      {/* Scroll Navigation */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-4">
        <button 
          onClick={() => scrollToReel('up')}
          className="p-2 bg-black/30 rounded-full backdrop-blur-sm text-white hover:bg-black/50 transition-colors"
          disabled={currentIndex === 0}
        >
          <ChevronUp size={20} />
        </button>
        <button 
          onClick={() => scrollToReel('down')}
          className="p-2 bg-black/30 rounded-full backdrop-blur-sm text-white hover:bg-black/50 transition-colors"
          disabled={currentIndex === mockReels.length - 1}
        >
          <ChevronDown size={20} />
        </button>
      </div>

      {/* Reels Container */}
      <div 
        ref={containerRef}
        className="h-full overflow-y-auto snap-y snap-mandatory scrollbar-hide"
        style={{ scrollBehavior: 'smooth' }}
      >
        {mockReels.map((reel, index) => (
          <div key={reel.id} className="relative h-full flex-shrink-0 snap-start">
            {/* Video/Image */}
            <div className="absolute inset-0">
              <img
                src={reel.thumbnail}
                alt="Reel thumbnail"
                className="w-full h-full object-cover"
              />
              {/* Video placeholder - in real app this would be a video element */}
              <div className="absolute inset-0 bg-black/20" />
            </div>

            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/60" />

            {/* Content Overlay */}
            <div className="absolute inset-0 flex">
              {/* Left side - Video click area */}
              <div 
                className="flex-1 flex items-center justify-center"
                onClick={() => setIsPlaying(!isPlaying)}
              >
                {!isPlaying && (
                  <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                    <div className="w-0 h-0 border-l-[20px] border-l-white border-y-[10px] border-y-transparent ml-1" />
                  </div>
                )}
              </div>

              {/* Right side - Actions */}
              <div className="w-16 flex flex-col items-center justify-end pb-24 gap-6">
                {/* Author Avatar */}
                <div className="relative">
                  <img
                    src={reel.author.avatar}
                    alt={reel.author.username}
                    className="w-12 h-12 rounded-full border-2 border-white"
                  />
                  {reel.author.verified && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-white rounded-full" />
                    </div>
                  )}
                </div>

                {/* Like Button */}
                <button 
                  onClick={() => toggleLike(reel.id)}
                  className="flex flex-col items-center gap-1"
                >
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center transition-all",
                    reel.engagement.isLiked ? "bg-red-500 scale-110" : "bg-black/30 backdrop-blur-sm"
                  )}>
                    <Heart 
                      size={20} 
                      className={cn(
                        "transition-colors",
                        reel.engagement.isLiked ? "text-white fill-current" : "text-white"
                      )} 
                    />
                  </div>
                  <span className="text-white text-xs font-medium">
                    {reel.engagement.likes > 1000 
                      ? `${(reel.engagement.likes / 1000).toFixed(1)}K`
                      : reel.engagement.likes
                    }
                  </span>
                </button>

                {/* Comment Button */}
                <button className="flex flex-col items-center gap-1">
                  <div className="w-12 h-12 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
                    <MessageCircle size={20} className="text-white" />
                  </div>
                  <span className="text-white text-xs font-medium">
                    {reel.engagement.comments}
                  </span>
                </button>

                {/* Share Button */}
                <button className="flex flex-col items-center gap-1">
                  <div className="w-12 h-12 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
                    <Share size={20} className="text-white" />
                  </div>
                  <span className="text-white text-xs font-medium">
                    {reel.engagement.shares}
                  </span>
                </button>

                {/* Music Icon */}
                <button className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
                  <Music size={16} className="text-white" />
                </button>
              </div>
            </div>

            {/* Bottom Content */}
            <div className="absolute bottom-0 left-0 right-16 p-4 text-white">
              {/* Author Info */}
              <div className="flex items-center gap-2 mb-2">
                <span className="font-semibold">@{reel.author.username}</span>
                <span className="text-sm text-white/70">• {reel.timestamp}</span>
              </div>

              {/* Caption */}
              <p className="text-sm mb-3 leading-relaxed">
                {reel.caption}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-3">
                {reel.tags.map((tag, tagIndex) => (
                  <button
                    key={tagIndex}
                    className="text-sm text-primary hover:text-primary/80 transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Music Info */}
              <div className="flex items-center gap-2 bg-black/30 rounded-full px-3 py-2 backdrop-blur-sm">
                <Music size={14} className="text-white" />
                <span className="text-sm text-white/90">
                  {reel.music.title} • {reel.music.artist}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Reels;