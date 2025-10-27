import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Story {
  id: string;
  user: {
    username: string;
    avatar: string;
  };
  image: string;
  timestamp: string;
}

interface StoryViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stories: Story[];
  initialStoryIndex: number;
}

const StoryViewer = ({ open, onOpenChange, stories, initialStoryIndex }: StoryViewerProps) => {
  const [currentStoryIndex, setCurrentStoryIndex] = useState(initialStoryIndex);
  const [progress, setProgress] = useState(0);

  const currentStory = stories[currentStoryIndex];

  useEffect(() => {
    if (!open) return;
    
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + 2;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [currentStoryIndex, open]);

  const handleNext = () => {
    if (currentStoryIndex < stories.length - 1) {
      setCurrentStoryIndex(currentStoryIndex + 1);
    } else {
      onOpenChange(false);
    }
  };

  const handlePrevious = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1);
    }
  };

  if (!currentStory) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md h-[90vh] p-0 bg-black border-0">
        <div className="relative w-full h-full">
          {/* Progress bars */}
          <div className="absolute top-0 left-0 right-0 z-10 flex gap-1 p-2">
            {stories.map((_, index) => (
              <div key={index} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full bg-white transition-all duration-100",
                    index < currentStoryIndex ? "w-full" : index === currentStoryIndex ? "" : "w-0"
                  )}
                  style={index === currentStoryIndex ? { width: `${progress}%` } : {}}
                />
              </div>
            ))}
          </div>

          {/* Header */}
          <div className="absolute top-4 left-0 right-0 z-10 px-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src={currentStory.user.avatar}
                alt={currentStory.user.username}
                className="w-8 h-8 rounded-full border-2 border-white"
              />
              <span className="text-white font-medium text-sm">{currentStory.user.username}</span>
              <span className="text-white/70 text-xs">{currentStory.timestamp}</span>
            </div>
            <button
              onClick={() => onOpenChange(false)}
              className="text-white hover:bg-white/20 p-1 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Story Image */}
          <img
            src={currentStory.image}
            alt="Story"
            className="w-full h-full object-cover"
          />

          {/* Navigation */}
          <div className="absolute inset-0 flex">
            <button
              onClick={handlePrevious}
              className="flex-1 cursor-pointer"
              disabled={currentStoryIndex === 0}
            />
            <button
              onClick={handleNext}
              className="flex-1 cursor-pointer"
            />
          </div>

          {/* Navigation buttons */}
          {currentStoryIndex > 0 && (
            <button
              onClick={handlePrevious}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-black/30 backdrop-blur-sm rounded-full p-2 text-white hover:bg-black/50 transition-colors"
            >
              <ChevronLeft size={24} />
            </button>
          )}
          {currentStoryIndex < stories.length - 1 && (
            <button
              onClick={handleNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-black/30 backdrop-blur-sm rounded-full p-2 text-white hover:bg-black/50 transition-colors"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StoryViewer;
