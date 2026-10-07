import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { X, ChevronLeft, ChevronRight, Pause, Play, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStories } from "@/contexts/StoriesContext";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import VerifiedBadge from "@/components/common/VerifiedBadge";

interface StoryViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string; // If viewing another user's stories
  viewOwnStories?: boolean; // If viewing own stories
}

const StoryViewer = ({ open, onOpenChange, userId, viewOwnStories = false }: StoryViewerProps) => {
  const { userStories, myStories, markAsViewed, deleteMyStory } = useStories();
  const { toast } = useToast();
  
  const [currentUserIndex, setCurrentUserIndex] = useState(0);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Get the stories to display
  const allUsers = viewOwnStories 
    ? [{ 
        id: 'my_stories', 
        user: { username: 'Your Story', avatar: '' }, 
        stories: myStories.map(s => ({ ...s, image: s.image })),
        hasViewed: true 
      }]
    : userStories;

  // Find starting user index if userId provided
  useEffect(() => {
    if (userId && !viewOwnStories) {
      const index = userStories.findIndex(u => u.id === userId);
      if (index !== -1) {
        setCurrentUserIndex(index);
        setCurrentStoryIndex(0);
      }
    }
  }, [userId, userStories, viewOwnStories]);

  const currentUser = allUsers[currentUserIndex];
  const currentStory = currentUser?.stories[currentStoryIndex];

  // Mark as viewed when opening
  const currentStoryId = currentStory?.id;
  const currentUserId = currentUser?.id;
  useEffect(() => {
    if (open && currentUserId && currentStoryId && !viewOwnStories) {
      markAsViewed(currentUserId, currentStoryId);
    }
  }, [open, currentUserId, currentStoryId, markAsViewed, viewOwnStories]);

  // Auto-progress timer
  useEffect(() => {
    if (!open || isPaused || !currentStory) return;
    
    setProgress(0);
    const duration = 5000; // 5 seconds per story
    const interval = 50;
    const increment = (interval / duration) * 100;

    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + increment;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [currentStoryIndex, currentUserIndex, open, isPaused]);

  const handleNext = useCallback(() => {
    if (!currentUser) return;
    
    if (currentStoryIndex < currentUser.stories.length - 1) {
      // Next story of same user
      setCurrentStoryIndex(prev => prev + 1);
      setProgress(0);
    } else if (currentUserIndex < allUsers.length - 1) {
      // Next user
      setCurrentUserIndex(prev => prev + 1);
      setCurrentStoryIndex(0);
      setProgress(0);
    } else {
      // End of all stories
      onOpenChange(false);
    }
  }, [currentUser, currentStoryIndex, currentUserIndex, allUsers.length, onOpenChange]);

  const handlePrevious = useCallback(() => {
    if (currentStoryIndex > 0) {
      // Previous story of same user
      setCurrentStoryIndex(prev => prev - 1);
      setProgress(0);
    } else if (currentUserIndex > 0) {
      // Previous user's last story
      const prevUser = allUsers[currentUserIndex - 1];
      setCurrentUserIndex(prev => prev - 1);
      setCurrentStoryIndex(prevUser.stories.length - 1);
      setProgress(0);
    }
  }, [currentStoryIndex, currentUserIndex, allUsers]);

  const handleDelete = () => {
    if (currentStory && viewOwnStories) {
      deleteMyStory(currentStory.id).catch(() => toast({ title: 'Could not delete story', variant: 'destructive' }));
      toast({
        title: "Story Deleted",
        description: "Your story has been removed",
      });
      if (myStories.length <= 1) {
        onOpenChange(false);
      } else {
        handleNext();
      }
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  if (!currentUser || !currentStory) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md h-[90vh] p-0 bg-black border-0 overflow-hidden">
        <div className="relative w-full h-full">
          {/* Progress bars */}
          <div className="absolute top-0 left-0 right-0 z-20 flex gap-1 p-3 bg-gradient-to-b from-black/60 to-transparent">
            {currentUser.stories.map((_, index) => (
              <div key={index} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full bg-white transition-all ease-linear",
                    index < currentStoryIndex ? "w-full" : index === currentStoryIndex ? "" : "w-0"
                  )}
                  style={index === currentStoryIndex ? { 
                    width: `${progress}%`,
                    transitionDuration: '50ms'
                  } : {}}
                />
              </div>
            ))}
          </div>

          {/* Header */}
          <div className="absolute top-8 left-0 right-0 z-20 px-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {!viewOwnStories && (
                <img
                  src={currentUser.user.avatar}
                  alt={currentUser.user.username}
                  className="w-10 h-10 rounded-full border-2 border-white object-cover"
                />
              )}
              <div>
                <span className="text-white font-semibold text-sm">
                  {viewOwnStories ? 'Your Story' : currentUser.user.username}
                </span>
                <p className="text-white/70 text-xs flex items-center gap-1">{formatTime(currentStory.timestamp)} <VerifiedBadge status={currentStory.verification} reasons={currentStory.reasons} /></p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPaused(!isPaused)}
                className="text-white hover:bg-white/20 p-2 rounded-full transition-colors"
              >
                {isPaused ? <Play size={20} /> : <Pause size={20} />}
              </button>
              {viewOwnStories && (
                <button
                  onClick={handleDelete}
                  className="text-white hover:bg-white/20 p-2 rounded-full transition-colors"
                >
                  <Trash2 size={20} />
                </button>
              )}
              <button
                onClick={() => onOpenChange(false)}
                className="text-white hover:bg-white/20 p-2 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Story Image */}
          {currentStory.mediaType === 'video' ? (
            <video key={currentStory.id} src={currentStory.image} className="w-full h-full object-cover" autoPlay playsInline muted={false} />
          ) : <img
            src={currentStory.image}
            alt="Story"
            className="w-full h-full object-cover"
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
            onMouseDown={() => setIsPaused(true)}
            onMouseUp={() => setIsPaused(false)}
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/placeholder.svg';
            }}
          />}

          {/* Touch navigation areas */}
          <div className="absolute inset-0 flex z-10">
            <button
              onClick={handlePrevious}
              className="flex-1 cursor-pointer"
              aria-label="Previous story"
            />
            <button
              onClick={handleNext}
              className="flex-1 cursor-pointer"
              aria-label="Next story"
            />
          </div>

          {/* Visible navigation buttons */}
          {(currentStoryIndex > 0 || currentUserIndex > 0) && (
            <Button
              onClick={handlePrevious}
              variant="ghost"
              size="icon"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-20 bg-black/30 backdrop-blur-sm text-white hover:bg-black/50 rounded-full"
            >
              <ChevronLeft size={24} />
            </Button>
          )}
          {(currentStoryIndex < currentUser.stories.length - 1 || currentUserIndex < allUsers.length - 1) && (
            <Button
              onClick={handleNext}
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-20 bg-black/30 backdrop-blur-sm text-white hover:bg-black/50 rounded-full"
            >
              <ChevronRight size={24} />
            </Button>
          )}

          {/* User switcher dots */}
          {allUsers.length > 1 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
              {allUsers.map((user, index) => (
                <button
                  key={user.id}
                  onClick={() => {
                    setCurrentUserIndex(index);
                    setCurrentStoryIndex(0);
                    setProgress(0);
                  }}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all",
                    index === currentUserIndex ? "bg-white w-4" : "bg-white/50"
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StoryViewer;
