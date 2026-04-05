import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Heart, MessageCircle, Share, Volume2, VolumeX, Upload, MoreHorizontal, Flag, Ban, UserPlus, UserMinus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";
import { clipsApi, ClipComment, ClipItem } from "@/services/clipsApi";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";
import ClipsSkeleton from "@/components/skeletons/ClipsSkeleton";

const Clips = () => {
  const { toast } = useToast();
  const { isKidsModeActive } = useKidsMode();
  const navigate = useNavigate();

  const [allClips, setAllClips] = useState<ClipItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isLoadingFeed, setIsLoadingFeed] = useState(false);
  const [feedOffset, setFeedOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [currentProfileId, setCurrentProfileId] = useState<string>("");

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadVideoFile, setUploadVideoFile] = useState<File | null>(null);
  const [uploadCoverFile, setUploadCoverFile] = useState<File | null>(null);
  const [uploadCaption, setUploadCaption] = useState("");
  const [uploadHashtags, setUploadHashtags] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsClipId, setCommentsClipId] = useState<string>("");
  const [comments, setComments] = useState<ClipComment[]>([]);
  const [commentInput, setCommentInput] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  const clips = useMemo(() => {
    if (!isKidsModeActive) return allClips;
    return allClips.filter(clip => isContentSafeForKids(clip.caption));
  }, [allClips, isKidsModeActive]);

  const containerRef = useRef<HTMLDivElement>(null);
  const seenClipIdsRef = useRef<Set<string>>(new Set());
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  const loadFeed = useCallback(async (reset = false) => {
    if (isLoadingFeed) return;

    setIsLoadingFeed(true);
    try {
      const offset = reset ? 0 : feedOffset;
      const incoming = await clipsApi.getFeed({
        profileId: currentProfileId,
        limit: 6,
        offset,
        excludeClipIds: Array.from(seenClipIdsRef.current),
      });

      if (incoming.length === 0) {
        setHasMore(false);
        return;
      }

      incoming.forEach((clip) => seenClipIdsRef.current.add(clip.id));

      if (reset) {
        setAllClips(incoming);
        setFeedOffset(incoming.length);
        setCurrentIndex(0);
      } else {
        setAllClips((prev) => {
          const map = new Map(prev.map((c) => [c.id, c]));
          incoming.forEach((c) => map.set(c.id, c));
          return Array.from(map.values());
        });
        setFeedOffset((prev) => prev + incoming.length);
      }
    } catch (error) {
      toast({
        title: "Feed error",
        description: "Could not load clips feed right now.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingFeed(false);
    }
  }, [currentProfileId, feedOffset, isLoadingFeed, toast]);

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      const profile = await clipsApi.getCurrentProfile();
      if (!profile || !isMounted) {
        toast({
          title: "No profile found",
          description: "Create a profile first to use Clips.",
          variant: "destructive",
        });
        return;
      }
      setCurrentProfileId(profile.id);
    };

    init();

    return () => {
      isMounted = false;
    };
  }, [toast]);

  useEffect(() => {
    if (!currentProfileId) return;

    seenClipIdsRef.current.clear();
    setFeedOffset(0);
    setHasMore(true);
    loadFeed(true);

    const unsubscribe = clipsApi.subscribeRealtime(() => {
      loadFeed(true);
    });

    return () => unsubscribe();
  }, [currentProfileId, loadFeed]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onScroll = () => {
      const index = Math.round(container.scrollTop / Math.max(container.clientHeight, 1));
      if (index >= 0 && index < clips.length) {
        setCurrentIndex(index);
      }

      const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < container.clientHeight * 1.5;
      if (nearBottom && hasMore && !isLoadingFeed) {
        loadFeed(false);
      }
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, [clips.length, hasMore, isLoadingFeed, loadFeed]);

  useEffect(() => {
    videoRefs.current.forEach((video, index, arr) => {
      if (video) {
        if (index === currentIndex) {
          video.muted = isMuted;
          video.play().catch(() => {});
        } else {
          video.pause();
        }

        if (index === currentIndex + 1 && arr[currentIndex + 1]) {
          arr[currentIndex + 1]?.load();
        }
      }
    });
  }, [currentIndex, isMuted]);

  const toggleLike = async (clipId: string) => {
    if (!currentProfileId) return;
    const target = clips.find((c) => c.id === clipId);
    if (!target) return;

    setAllClips((prev) => prev.map((clip) => {
      if (clip.id !== clipId) return clip;
      const nextIsLiked = !clip.isLiked;
      return {
        ...clip,
        isLiked: nextIsLiked,
        likesCount: nextIsLiked ? clip.likesCount + 1 : Math.max(clip.likesCount - 1, 0),
      };
    }));

    try {
      await clipsApi.toggleLike(clipId, currentProfileId, target.isLiked);
    } catch {
      setAllClips((prev) => prev.map((clip) => clip.id === clipId ? target : clip));
      toast({ title: "Like failed", description: "Please try again.", variant: "destructive" });
    }
  };

  const openComments = async (clipId: string) => {
    setCommentsClipId(clipId);
    setCommentsOpen(true);
    try {
      const data = await clipsApi.getComments(clipId);
      setComments(data);
    } catch {
      toast({ title: "Comments unavailable", description: "Could not load comments.", variant: "destructive" });
    }
  };

  const submitComment = async () => {
    if (!currentProfileId || !commentsClipId || !commentInput.trim()) return;

    setSubmittingComment(true);
    const optimisticId = `temp-${Date.now()}`;
    const optimisticComment: ClipComment = {
      id: optimisticId,
      clipId: commentsClipId,
      profileId: currentProfileId,
      content: commentInput.trim(),
      createdAt: new Date().toISOString(),
      author: {
        id: currentProfileId,
        username: "you",
        displayName: "You",
        avatarUrl: "/placeholder.svg",
      },
    };

    setComments((prev) => [optimisticComment, ...prev]);
    setAllClips((prev) => prev.map((clip) => clip.id === commentsClipId ? { ...clip, commentsCount: clip.commentsCount + 1 } : clip));

    const content = commentInput;
    setCommentInput("");

    try {
      const created = await clipsApi.addComment(commentsClipId, currentProfileId, content);
      setComments((prev) => prev.map((c) => c.id === optimisticId ? created : c));
    } catch {
      setComments((prev) => prev.filter((c) => c.id !== optimisticId));
      setAllClips((prev) => prev.map((clip) => clip.id === commentsClipId ? { ...clip, commentsCount: Math.max(clip.commentsCount - 1, 0) } : clip));
      toast({ title: "Comment failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleShare = async (clipId: string) => {
    const shareUrl = `${window.location.origin}/clips/${clipId}`;

    setAllClips((prev) => prev.map((clip) => clip.id === clipId ? { ...clip, sharesCount: clip.sharesCount + 1 } : clip));

    try {
      if (navigator.share) {
        await navigator.share({ title: "Check this clip", url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
      }
      await clipsApi.shareClip(clipId);
      toast({ title: "Shared", description: "Clip link is ready." });
    } catch {
      setAllClips((prev) => prev.map((clip) => clip.id === clipId ? { ...clip, sharesCount: Math.max(clip.sharesCount - 1, 0) } : clip));
      toast({ title: "Share cancelled", description: "Clip share was not completed.", variant: "destructive" });
    }
  };

  const toggleFollow = async (creatorProfileId: string, isFollowing: boolean) => {
    if (!currentProfileId || currentProfileId === creatorProfileId) return;

    setAllClips((prev) => prev.map((clip) => clip.profileId === creatorProfileId ? { ...clip, isFollowing: !isFollowing } : clip));

    try {
      await clipsApi.toggleFollow(currentProfileId, creatorProfileId, isFollowing);
    } catch {
      setAllClips((prev) => prev.map((clip) => clip.profileId === creatorProfileId ? { ...clip, isFollowing } : clip));
      toast({ title: "Follow failed", description: "Please try again.", variant: "destructive" });
    }
  };

  const handleReport = async (clipId: string) => {
    if (!currentProfileId) return;
    try {
      await clipsApi.reportClip(clipId, currentProfileId, "User reported from feed");
      toast({ title: "Reported", description: "Thanks. We will review this clip." });
    } catch {
      toast({ title: "Report failed", description: "Try again later.", variant: "destructive" });
    }
  };

  const handleBlockCreator = async (creatorProfileId: string) => {
    if (!currentProfileId) return;
    try {
      await clipsApi.blockCreator(currentProfileId, creatorProfileId);
      setAllClips((prev) => prev.filter((clip) => clip.profileId !== creatorProfileId));
      toast({ title: "Creator blocked", description: "You will no longer see this creator's clips." });
    } catch {
      toast({ title: "Block failed", description: "Please try again.", variant: "destructive" });
    }
  };

  const uploadClip = async () => {
    if (!currentProfileId || !uploadVideoFile) {
      toast({ title: "Video required", description: "Choose a 10-60 second video.", variant: "destructive" });
      return;
    }

    const hashtags = uploadHashtags
      .split(/[\s,]+/)
      .map((tag) => tag.trim())
      .filter(Boolean)
      .map((tag) => tag.startsWith("#") ? tag.toLowerCase() : `#${tag.toLowerCase()}`);

    setUploading(true);
    setUploadProgress(0);

    try {
      const created = await clipsApi.uploadClip({
        profileId: currentProfileId,
        videoFile: uploadVideoFile,
        coverFile: uploadCoverFile || undefined,
        caption: uploadCaption,
        hashtags,
        onProgress: setUploadProgress,
      });

      setAllClips((prev) => [created, ...prev]);
      seenClipIdsRef.current.add(created.id);
      setUploadOpen(false);
      setUploadVideoFile(null);
      setUploadCoverFile(null);
      setUploadCaption("");
      setUploadHashtags("");
      setUploadProgress(0);
      toast({ title: "Clip uploaded", description: "Your clip is now live." });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error?.message || "Could not upload clip.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black">
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
        <h1 className="text-white font-bold text-xl">Clips</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMuted((prev) => !prev)}
            className="p-2 bg-black/35 rounded-full backdrop-blur-sm"
            aria-label="Toggle mute"
          >
            {isMuted ? <VolumeX size={18} className="text-white" /> : <Volume2 size={18} className="text-white" />}
          </button>
          <button
            onClick={() => setUploadOpen(true)}
            className="p-2 bg-black/35 rounded-full backdrop-blur-sm"
            aria-label="Upload clip"
          >
            <Upload size={18} className="text-white" />
          </button>
        </div>
      </div>

      <div 
        ref={containerRef}
        className="h-full overflow-y-auto snap-y snap-mandatory scrollbar-hide"
        style={{ scrollBehavior: "smooth" }}
      >
        {clips.length === 0 && !isLoadingFeed && !currentProfileId && <ClipsSkeleton />}
        {clips.length === 0 && !isLoadingFeed && currentProfileId && (
          <div className="h-full flex items-center justify-center text-white/80">
            No clips yet. Be the first creator.
          </div>
        )}
        {clips.length === 0 && isLoadingFeed && <ClipsSkeleton />}

        {clips.map((clip, index) => (
          <div key={clip.id} className="relative h-full flex-shrink-0 snap-start overflow-hidden">
            <video
              ref={(el) => {
                videoRefs.current[index] = el;
              }}
              className="absolute inset-0 h-full w-full object-cover"
              src={clip.videoUrl}
              poster={clip.thumbnailUrl || undefined}
              playsInline
              loop
              muted={isMuted}
              preload={index <= currentIndex + 1 ? "auto" : "metadata"}
              onClick={(event) => {
                const video = event.currentTarget;
                if (video.paused) {
                  video.play().catch(() => {});
                } else {
                  video.pause();
                }
              }}
            />

            <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/70" />

            <div className="absolute inset-0 flex">
              <div className="flex-1" />

              <div className="w-16 flex flex-col items-center justify-end pb-24 gap-6">
                <div className="relative">
                  <button onClick={() => navigate(`/creator/${clip.profileId}`)}>
                    <img
                      src={clip.author.avatarUrl}
                      alt={clip.author.username}
                      className="w-12 h-12 rounded-full border-2 border-white"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                  </button>
                </div>

                <button 
                  onClick={() => toggleLike(clip.id)}
                  className="flex flex-col items-center gap-1"
                >
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center transition-all",
                    clip.isLiked ? "bg-red-500 scale-110" : "bg-black/35 backdrop-blur-sm"
                  )}>
                    <Heart 
                      size={20} 
                      className={cn(
                        "transition-colors",
                        clip.isLiked ? "text-white fill-current" : "text-white"
                      )} 
                    />
                  </div>
                  <span className="text-white text-xs font-medium">
                    {clip.likesCount > 1000 
                      ? `${(clip.likesCount / 1000).toFixed(1)}K`
                      : clip.likesCount
                    }
                  </span>
                </button>

                <button 
                  onClick={() => openComments(clip.id)}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="w-12 h-12 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                    <MessageCircle size={20} className="text-white" />
                  </div>
                  <span className="text-white text-xs font-medium">
                    {clip.commentsCount}
                  </span>
                </button>

                <button 
                  onClick={() => handleShare(clip.id)}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="w-12 h-12 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                    <Share size={20} className="text-white" />
                  </div>
                  <span className="text-white text-xs font-medium">
                    {clip.sharesCount}
                  </span>
                </button>

                <button
                  onClick={() => toggleFollow(clip.profileId, clip.isFollowing)}
                  className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center"
                >
                  {clip.isFollowing ? <UserMinus size={16} className="text-white" /> : <UserPlus size={16} className="text-white" />}
                </button>

                <div className="relative group">
                  <button className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                    <MoreHorizontal size={16} className="text-white" />
                  </button>
                  <div className="absolute right-12 bottom-0 hidden group-hover:flex flex-col gap-2 bg-black/70 rounded-xl p-2 backdrop-blur-sm">
                    <button onClick={() => handleReport(clip.id)} className="text-white text-xs flex items-center gap-1 px-2 py-1">
                      <Flag size={12} /> Report
                    </button>
                    <button onClick={() => handleBlockCreator(clip.profileId)} className="text-white text-xs flex items-center gap-1 px-2 py-1">
                      <Ban size={12} /> Block
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-16 p-4 text-white">
              <div className="flex items-center gap-2 mb-2">
                <button className="font-semibold" onClick={() => navigate(`/creator/${clip.profileId}`)}>@{clip.author.username}</button>
                <span className="text-sm text-white/70">• {new Date(clip.createdAt).toLocaleDateString()}</span>
              </div>

              <p className="text-sm mb-3 leading-relaxed">
                {clip.caption}
              </p>

              <div className="flex flex-wrap gap-2 mb-3">
                {clip.hashtags.map((tag, tagIndex) => (
                  <button
                    key={tagIndex}
                    className="text-sm text-primary hover:text-primary/80 transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}

        {isLoadingFeed && (
          <div className="h-20 text-center text-white/80 py-6">Loading clips...</div>
        )}
      </div>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Clip</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <Input type="file" accept="video/*" onChange={(e) => setUploadVideoFile(e.target.files?.[0] || null)} />
            <Input type="file" accept="image/*" onChange={(e) => setUploadCoverFile(e.target.files?.[0] || null)} />
            <Textarea
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
              placeholder="Write a caption..."
              maxLength={500}
            />
            <Input
              value={uploadHashtags}
              onChange={(e) => setUploadHashtags(e.target.value)}
              placeholder="#tech #fun"
            />

            {uploading && <Progress value={uploadProgress} />}

            <Button onClick={uploadClip} disabled={uploading || !uploadVideoFile} className="w-full">
              {uploading ? "Uploading..." : "Publish clip"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={commentsOpen} onOpenChange={setCommentsOpen}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Comments</DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {comments.map((comment) => (
              <div key={comment.id} className="rounded-lg bg-muted/60 p-2">
                <p className="text-sm font-medium">@{comment.author.username}</p>
                <p className="text-sm text-muted-foreground">{comment.content}</p>
              </div>
            ))}
            {comments.length === 0 && <p className="text-sm text-muted-foreground">No comments yet</p>}
          </div>

          <div className="mt-3 flex gap-2">
            <Input
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Write a comment..."
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submitComment();
                }
              }}
            />
            <Button onClick={submitComment} disabled={submittingComment || !commentInput.trim()}>
              Send
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Clips;