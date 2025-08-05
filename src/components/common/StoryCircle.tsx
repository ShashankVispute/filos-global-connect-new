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
      <div className={cn("flex flex-col items-center gap-2 cursor-pointer group", className)}>
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-gradient-primary flex items-center justify-center shadow-soft hover-lift transition-all duration-300 group-hover:shadow-glow">
            <Plus size={20} className="text-primary-foreground group-hover:scale-110 transition-transform duration-300" />
          </div>
          <div className="absolute inset-0 rounded-full bg-gradient-primary opacity-0 group-hover:opacity-20 blur-md transition-opacity duration-300"></div>
        </div>
        <span className="text-xs text-muted-foreground text-center max-w-[64px] truncate group-hover:text-foreground transition-colors font-medium">
          Your Story
        </span>
      </div>
    );
  }

  if (!story) return null;

  return (
    <div className={cn("flex flex-col items-center gap-2 cursor-pointer group", className)}>
      <div className="relative">
        <div className={cn(
          "w-16 h-16 rounded-full p-[2px] transition-all duration-300 hover-lift",
          story.hasNew ? "bg-gradient-primary shadow-glow animate-pulse-glow" : "bg-gradient-subtle hover:bg-gradient-primary"
        )}>
          <img
            src={story.user.avatar}
            alt={story.user.username}
            className="w-full h-full rounded-full border-2 border-background object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
        {story.hasNew && (
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full border-2 border-background animate-pulse-glow shadow-glow"></div>
        )}
        <div className="absolute inset-0 rounded-full bg-gradient-primary opacity-0 group-hover:opacity-10 blur-sm transition-opacity duration-300"></div>
      </div>
      <span className="text-xs text-muted-foreground text-center max-w-[64px] truncate group-hover:text-foreground transition-colors font-medium">
        {story.user.username}
      </span>
    </div>
  );
};

export default StoryCircle;