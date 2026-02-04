import { Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import StoryModal from "@/components/home/StoryModal";
import StoryViewer from "@/components/home/StoryViewer";
import { useStories } from "@/contexts/StoriesContext";

interface StoryCircleProps {
  userId?: string;
  isAddStory?: boolean;
  className?: string;
}

const StoryCircle = ({ userId, isAddStory = false, className }: StoryCircleProps) => {
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const { userStories, myStories } = useStories();

  const userStory = userId ? userStories.find(u => u.id === userId) : null;
  const hasMyStories = myStories.length > 0;

  const handleAddStory = () => {
    setStoryModalOpen(true);
  };

  const handleViewStory = () => {
    if (userStory || (isAddStory && hasMyStories)) {
      setViewerOpen(true);
    }
  };

  if (isAddStory) {
    return (
      <>
        <div 
          onClick={hasMyStories ? handleViewStory : handleAddStory}
          className={cn("flex flex-col items-center gap-2 cursor-pointer group", className)}
        >
          <div className="relative">
            <div className={cn(
              "w-16 h-16 rounded-full flex items-center justify-center shadow-soft hover-lift transition-all duration-300",
              hasMyStories 
                ? "bg-gradient-primary p-[2px]" 
                : "bg-gradient-primary group-hover:shadow-glow"
            )}>
              {hasMyStories ? (
                <div className="w-full h-full rounded-full bg-muted flex items-center justify-center">
                  <img 
                    src={myStories[myStories.length - 1].image} 
                    alt="Your story"
                    className="w-full h-full rounded-full object-cover"
                  />
                </div>
              ) : (
                <Plus size={20} className="text-primary-foreground group-hover:scale-110 transition-transform duration-300" />
              )}
            </div>
            {!hasMyStories && (
              <div className="absolute inset-0 rounded-full bg-gradient-primary opacity-0 group-hover:opacity-20 blur-md transition-opacity duration-300"></div>
            )}
            {hasMyStories && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleAddStory();
                }}
                className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary rounded-full border-2 border-background flex items-center justify-center shadow-md hover:scale-110 transition-transform"
              >
                <Plus size={12} className="text-primary-foreground" />
              </button>
            )}
          </div>
          <span className="text-xs text-muted-foreground text-center max-w-[64px] truncate group-hover:text-foreground transition-colors font-medium">
            Your Story
          </span>
        </div>
        <StoryModal open={storyModalOpen} onOpenChange={setStoryModalOpen} />
        <StoryViewer 
          open={viewerOpen} 
          onOpenChange={setViewerOpen}
          viewOwnStories={true}
        />
      </>
    );
  }

  if (!userStory) return null;

  return (
    <>
      <div 
        onClick={handleViewStory}
        className={cn("flex flex-col items-center gap-2 cursor-pointer group", className)}
      >
        <div className="relative">
          <div className={cn(
            "w-16 h-16 rounded-full p-[2px] transition-all duration-300 hover-lift",
            !userStory.hasViewed ? "bg-gradient-primary shadow-glow animate-pulse-glow" : "bg-gradient-subtle hover:bg-gradient-primary"
          )}>
            <img
              src={userStory.user.avatar}
              alt={userStory.user.username}
              className="w-full h-full rounded-full border-2 border-background object-cover transition-transform duration-300 group-hover:scale-105"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/placeholder.svg';
              }}
            />
          </div>
          {!userStory.hasViewed && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full border-2 border-background animate-pulse-glow shadow-glow"></div>
          )}
          {userStory.stories.length > 1 && (
            <div className="absolute -bottom-1 right-0 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded-full font-bold">
              {userStory.stories.length}
            </div>
          )}
          <div className="absolute inset-0 rounded-full bg-gradient-primary opacity-0 group-hover:opacity-10 blur-sm transition-opacity duration-300"></div>
        </div>
        <span className="text-xs text-muted-foreground text-center max-w-[64px] truncate group-hover:text-foreground transition-colors font-medium">
          {userStory.user.username}
        </span>
      </div>
      <StoryViewer 
        open={viewerOpen} 
        onOpenChange={setViewerOpen}
        userId={userId}
      />
    </>
  );
};

export default StoryCircle;
