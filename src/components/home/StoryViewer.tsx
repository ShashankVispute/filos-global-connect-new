import { useState, useEffect, useCallback, useRef } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { X, ChevronLeft, ChevronRight, Pause, Play, Trash2, Music2, Volume2, VolumeX, MapPin } from "lucide-react";
import { getStoryFontClass, getStoryTextStyles } from "@/components/home/storyOverlays";
import { cn } from "@/lib/utils";
import { useStories } from "@/contexts/StoriesContext";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import VerifiedBadge from "@/components/common/VerifiedBadge";

interface StoryViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string;
  viewOwnStories?: boolean;
}

const StoryViewer = ({ open, onOpenChange, userId, viewOwnStories = false }: StoryViewerProps) => {
  const { userStories, myStories, markAsViewed, deleteMyStory } = useStories();
  const { toast } = useToast();

  // ── State ─────────────────────────────────────────────────
  const [currentUserIndex, setCurrentUserIndex] = useState(0);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const storyAudioRef = useRef<HTMLAudioElement | null>(null);

  // ── Derived values ────────────────────────────────────────
  const allUsers = viewOwnStories
    ? [{ id: 'my_stories', user: { username: 'Your Story', avatar: '' }, stories: myStories, hasViewed: true }]
    : userStories;

  const currentUser = allUsers[currentUserIndex];
  const currentStory = currentUser?.stories[currentStoryIndex];

  // ── Callbacks (must be defined BEFORE any refs/effects that use them) ──
  const handleNext = useCallback(() => {
    if (!currentUser) return;
    if (currentStoryIndex < currentUser.stories.length - 1) {
      setCurrentStoryIndex(prev => prev + 1);
      setProgress(0);
    } else if (currentUserIndex < allUsers.length - 1) {
      setCurrentUserIndex(prev => prev + 1);
      setCurrentStoryIndex(0);
      setProgress(0);
    } else {
      onOpenChange(false);
    }
  }, [currentUser, currentStoryIndex, currentUserIndex, allUsers.length, onOpenChange]);

  const handlePrevious = useCallback(() => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(prev => prev - 1);
      setProgress(0);
    } else if (currentUserIndex > 0) {
      const prevUser = allUsers[currentUserIndex - 1];
      setCurrentUserIndex(prev => prev - 1);
      setCurrentStoryIndex(prevUser.stories.length - 1);
      setProgress(0);
    }
  }, [currentStoryIndex, currentUserIndex, allUsers]);

  // ── Ref for stable timer access (declared AFTER handleNext) ──
  const handleNextRef = useRef<() => void>(() => {});
  useEffect(() => { handleNextRef.current = handleNext; }, [handleNext]);

  // ── Effects ───────────────────────────────────────────────

  // Set starting user when userId prop changes
  useEffect(() => {
    if (userId && !viewOwnStories) {
      const index = userStories.findIndex(u => u.id === userId);
      if (index !== -1) {
        setCurrentUserIndex(index);
        setCurrentStoryIndex(0);
      }
    }
  }, [userId, userStories, viewOwnStories]);

  // Mark story as viewed
  const currentStoryId = currentStory?.id;
  const currentUserId = currentUser?.id;
  useEffect(() => {
    if (open && currentUserId && currentStoryId && !viewOwnStories) {
      markAsViewed(currentUserId, currentStoryId);
    }
  }, [open, currentUserId, currentStoryId, markAsViewed, viewOwnStories]);

  // Reset progress on story/user change
  useEffect(() => { setProgress(0); }, [currentStoryIndex, currentUserIndex]);

  // Auto-progress timer
  useEffect(() => {
    if (!open || isPaused || !currentStory) return;
    setProgress(0);
    const duration = currentStory.mediaType === 'video'
      ? 30000
      : currentStory.musicPreviewUrl && currentStory.musicDurationSeconds
        ? currentStory.musicDurationSeconds * 1000
        : 5000;
    const interval = 50;
    const increment = (interval / duration) * 100;

    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          handleNextRef.current();
          return 0;
        }
        return prev + increment;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [currentStoryIndex, currentUserIndex, open, isPaused, currentStory?.mediaType, currentStory?.musicPreviewUrl, currentStory?.musicDurationSeconds]);

  // Play attached story music preview from chosen start time & duration
  useEffect(() => {
    if (storyAudioRef.current) {
      storyAudioRef.current.pause();
      storyAudioRef.current = null;
    }
    if (!open || !currentStory?.musicPreviewUrl) return;

    const startSec = Math.max(0, currentStory.musicStartSeconds ?? 0);
    const clipSec = Math.max(5, currentStory.musicDurationSeconds ?? 15);
    const endSec = Math.min(30, startSec + clipSec);

    const audio = new Audio(currentStory.musicPreviewUrl);
    audio.volume = 0.65;
    audio.muted = isMuted;
    audio.onloadedmetadata = () => {
      if (startSec > 0 && startSec < (audio.duration || 30)) {
        audio.currentTime = startSec;
      }
    };
    audio.ontimeupdate = () => {
      if (audio.currentTime >= endSec) {
        audio.currentTime = startSec;
      }
    };
    storyAudioRef.current = audio;
    if (!isPaused) {
      audio.play().catch(() => {});
    }

    return () => {
      audio.pause();
      storyAudioRef.current = null;
    };
  }, [open, currentStory?.id, currentStory?.musicPreviewUrl, currentStory?.musicStartSeconds, currentStory?.musicDurationSeconds]);

  useEffect(() => {
    const audio = storyAudioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
    if (isPaused) audio.pause();
    else if (open) audio.play().catch(() => {});
  }, [isPaused, isMuted, open]);

  // ── Helpers ───────────────────────────────────────────────
  const handleDelete = () => {
    if (!currentStory || !viewOwnStories) return;
    deleteMyStory(currentStory.id).catch(() => toast({ title: 'Could not delete story', variant: 'destructive' }));
    toast({ title: "Story Deleted", description: "Your story has been removed" });
    if (myStories.length <= 1) {
      onOpenChange(false);
    } else {
      handleNext();
    }
  };

  const formatTime = (date: Date) => {
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  // ── Render ────────────────────────────────────────────────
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
                  style={index === currentStoryIndex ? { width: `${progress}%`, transitionDuration: '50ms' } : {}}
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
                <p className="text-white/70 text-xs flex items-center gap-1">
                  {formatTime(currentStory.timestamp)}
                  <VerifiedBadge status={currentStory.verification} reasons={currentStory.reasons} />
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {currentStory.musicPreviewUrl && (
                <button
                  onClick={() => setIsMuted((m) => !m)}
                  className="text-white hover:bg-white/20 p-2 rounded-full transition-colors"
                  aria-label={isMuted ? "Unmute music" : "Mute music"}
                >
                  {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
              )}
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

          {/* Media */}
          {currentStory.mediaType === 'video' ? (
            <video
              key={currentStory.id}
              src={currentStory.image}
              className="w-full h-full object-cover"
              autoPlay
              playsInline
            />
          ) : (
            <img
              src={currentStory.image}
              alt="Story"
              className="w-full h-full object-cover"
              onTouchStart={() => setIsPaused(true)}
              onTouchEnd={() => setIsPaused(false)}
              onMouseDown={() => setIsPaused(true)}
              onMouseUp={() => setIsPaused(false)}
              onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }}
            />
          )}

          {/* Story Overlays (Drawing, Text Stickers, Location Sticker) */}
          {currentStory.overlays?.drawingDataUrl && (
            <img
              src={currentStory.overlays.drawingDataUrl}
              alt=""
              className="pointer-events-none absolute inset-0 w-full h-full object-contain z-[15]"
            />
          )}

          {currentStory.overlays?.texts?.map((item) => (
            <div
              key={item.id}
              className={cn(
                "pointer-events-none absolute z-[16] -translate-x-1/2 -translate-y-1/2 text-center max-w-[85%] break-words whitespace-pre-wrap",
                getStoryFontClass(item.font)
              )}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                ...getStoryTextStyles(item),
              }}
            >
              {item.text}
            </div>
          ))}

          {currentStory.overlays?.location && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-[16]"
              style={{
                left: `${currentStory.overlays.locationPos?.x ?? 50}%`,
                top: `${currentStory.overlays.locationPos?.y ?? 20}%`,
              }}
            >
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl shadow-lg text-xs font-bold",
                  currentStory.overlays.locationStyle === "dark"
                    ? "bg-black/75 text-white border border-white/15 backdrop-blur-md"
                    : currentStory.overlays.locationStyle === "gradient"
                      ? "bg-gradient-to-r from-fuchsia-600 to-orange-500 text-white"
                      : "bg-white/95 text-slate-900"
                )}
              >
                <MapPin
                  size={13}
                  className={currentStory.overlays.locationStyle === "light" || !currentStory.overlays.locationStyle ? "text-fuchsia-600 shrink-0" : "text-white shrink-0"}
                />
                <span>{currentStory.overlays.location}</span>
              </div>
            </div>
          )}

          {/* Touch tap zones (left = prev, right = next) */}
          <div className="absolute inset-0 flex z-10">
            <button onClick={handlePrevious} className="flex-1 cursor-pointer" aria-label="Previous story" />
            <button onClick={handleNext} className="flex-1 cursor-pointer" aria-label="Next story" />
          </div>

          {/* Floating Music Pill */}
          {currentStory.musicTitle && (
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none max-w-[85%]"
              style={{
                left: `${currentStory.overlays?.musicPos?.x ?? 50}%`,
                top: `${currentStory.overlays?.musicPos?.y ?? 82}%`,
              }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white max-w-full">
                {currentStory.musicCover ? (
                  <img src={currentStory.musicCover} alt="" className="w-5 h-5 rounded-full object-cover shrink-0" />
                ) : (
                  <Music2 size={13} className="shrink-0" />
                )}
                <span className="text-xs font-medium truncate">
                  {currentStory.musicTitle}
                  {currentStory.musicArtist ? ` · ${currentStory.musicArtist}` : ""}
                </span>
              </div>
            </div>
          )}

          {/* Chevron navigation */}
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
                  onClick={() => { setCurrentUserIndex(index); setCurrentStoryIndex(0); setProgress(0); }}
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
