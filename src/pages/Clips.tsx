import { useState, useRef, useEffect, useMemo } from "react";
import { Heart, MessageCircle, Share, Music, MoreHorizontal, ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/use-toast";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";

const Clips = () => {
  const { clips: allClips, updateClipLike, updateClipComment, updateClipShare, loadMoreClips } = useAppState();
  const { toast } = useToast();
  const { isKidsModeActive } = useKidsMode();
  
  // Filter clips for kids mode
  const clips = useMemo(() => {
    if (!isKidsModeActive) return allClips;
    return allClips.filter(clip => isContentSafeForKids(clip.caption));
  }, [allClips, isKidsModeActive]);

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
      
      if (index !== currentIndex && index >= 0 && index < clips.length) {
        setCurrentIndex(index);
      }

      // Load more clips when near bottom
      const scrollHeight = container.scrollHeight;
      const clientHeight = container.clientHeight;
      if (scrollHeight - scrollTop - clientHeight < windowHeight * 2) {
        loadMoreClips();
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, [currentIndex, loadMoreClips]);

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
      : Math.min(clips.length - 1, currentIndex + 1);
    
    containerRef.current.scrollTo({
      top: newIndex * containerRef.current.clientHeight,
      behavior: 'smooth'
    });
  };

  const toggleLike = (clipId: string) => {
    updateClipLike(clipId);
  };

  const handleComment = (clipId: string) => {
    updateClipComment(clipId);
    toast({
      title: "Comment Added",
      description: "Your comment has been posted",
    });
  };

  const handleShare = (clipId: string) => {
    updateClipShare(clipId);
    toast({
      title: "Clip Shared",
      description: "Clip has been shared successfully",
    });
  };

  return (
    <div className="fixed inset-0 bg-black">
      {/* Navigation Controls */}
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
        <h1 className="text-white font-bold text-xl">Clips</h1>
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
          disabled={currentIndex === clips.length - 1}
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
        {clips.map((clip, index) => (
          <div key={clip.id} className="relative h-full flex-shrink-0 snap-start">
            {/* Video/Image */}
            <div className="absolute inset-0">
              <img
                src={clip.thumbnail}
                alt="Clip thumbnail"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/placeholder.svg';
                }}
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
                    src={clip.author.avatar}
                    alt={clip.author.username}
                    className="w-12 h-12 rounded-full border-2 border-white"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/placeholder.svg';
                    }}
                  />
                  {clip.author.verified && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-white rounded-full" />
                    </div>
                  )}
                </div>

                {/* Like Button */}
                <button 
                  onClick={() => toggleLike(clip.id)}
                  className="flex flex-col items-center gap-1"
                >
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center transition-all",
                    clip.engagement.isLiked ? "bg-red-500 scale-110" : "bg-black/30 backdrop-blur-sm"
                  )}>
                    <Heart 
                      size={20} 
                      className={cn(
                        "transition-colors",
                        clip.engagement.isLiked ? "text-white fill-current" : "text-white"
                      )} 
                    />
                  </div>
                  <span className="text-white text-xs font-medium">
                    {clip.engagement.likes > 1000 
                      ? `${(clip.engagement.likes / 1000).toFixed(1)}K`
                      : clip.engagement.likes
                    }
                  </span>
                </button>

                {/* Comment Button */}
                <button 
                  onClick={() => handleComment(clip.id)}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="w-12 h-12 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
                    <MessageCircle size={20} className="text-white" />
                  </div>
                  <span className="text-white text-xs font-medium">
                    {clip.engagement.comments}
                  </span>
                </button>

                {/* Share Button */}
                <button 
                  onClick={() => handleShare(clip.id)}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="w-12 h-12 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
                    <Share size={20} className="text-white" />
                  </div>
                  <span className="text-white text-xs font-medium">
                    {clip.engagement.shares}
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
                <span className="font-semibold">@{clip.author.username}</span>
                <span className="text-sm text-white/70">• {clip.timestamp}</span>
              </div>

              {/* Caption */}
              <p className="text-sm mb-3 leading-relaxed">
                {clip.caption}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-3">
                {clip.tags.map((tag, tagIndex) => (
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
                  {clip.music.title} • {clip.music.artist}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Clips;