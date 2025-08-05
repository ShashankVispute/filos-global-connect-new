import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface StoryCircleProps {
  story?: {
    id: string;
    user: {
      username: string;
      avatar: string;
    };
    hasNew: boolean;
  };
  isAddStory?: boolean;
  className?: string;
}

const StoryCircle = ({ story, isAddStory = false, className }: StoryCircleProps) => {
  if (isAddStory) {
    return (
      <div className={cn("flex flex-col items-center gap-1", className)}>
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-gradient-primary flex items-center justify-center">
            <Plus size={20} className="text-primary-foreground" />
          </div>
        </div>
        <span className="text-xs text-muted-foreground text-center max-w-[64px] truncate">
          Your Story
        </span>
      </div>
    );
  }

  if (!story) return null;

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <div className="relative">
        <div className={cn(
          "w-16 h-16 rounded-full p-[2px]",
          story.hasNew ? "bg-gradient-primary" : "bg-muted"
        )}>
          <img
            src={story.user.avatar}
            alt={story.user.username}
            className="w-full h-full rounded-full border-2 border-background object-cover"
          />
        </div>
        {story.hasNew && (
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full border-2 border-background"></div>
        )}
      </div>
      <span className="text-xs text-muted-foreground text-center max-w-[64px] truncate">
        {story.user.username}
      </span>
    </div>
  );
};

export default StoryCircle;