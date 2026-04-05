import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Heart, MessageCircle, Share, Volume2, VolumeX, Upload, MoreHorizontal, Flag, Ban, UserPlus, UserMinus, Copy, Send } from "lucide-react";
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
  const [hasMore, setHasMore] = useState(true);
  const [currentProfileId, setCurrentProfileId] = useState<string>("");
  const [initialLoading, setInitialLoading] = useState(true);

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

  const [shareOpen, setShareOpen] = useState(false);
  const [shareClipId, setShareClipId] = useState<string>("");

  const clips = useMemo(() => {
    if (!isKidsModeActive) return allClips;
    return allClips.filter(clip => isContentSafeForKids(clip.caption));
  }, [allClips, isKidsModeActive]);

  const containerRef = useRef<HTMLDivElement>(null);
  const seenClipIdsRef = useRef<Set<string>>(new Set());
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const feedOffsetRef = useRef(0);
  const isLoadingRef = useRef(false);

  const loadFeed = useCallback(async (reset = false) => {
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;

    try {
      const offset = reset ? 0 : feedOffsetRef.current;
      const incoming = await clipsApi.getFeed({
        profileId: currentProfileId,
        limit: 6,
        offset,
        excludeClipIds: reset ? [] : Array.from(seenClipIdsRef.current),
      });

      if (incoming.length === 0) {
        setHasMore(false);
        return;
      }

      incoming.forEach((clip) => seenClipIdsRef.current.add(clip.id));

      if (reset) {
        setAllClips(incoming);
        feedOffsetRef.current = incoming.length;
        setCurrentIndex(0);
      } else {
        setAllClips((prev) => {
          const map = new Map(prev.map((c) => [c.id, c]));
          incoming.forEach((c) => map.set(c.id, c));
          return Array.from(map.values());
        });
        feedOffsetRef.current += incoming.length;
      }
    } catch {
      toast({
        title: "Feed error",
        description: "Could not load clips feed right now.",
        variant: "destructive",
      });
    } finally {
      isLoadingRef.current = false;
      setInitialLoading(false);
    }
  }, [currentProfileId, toast]);

  // Init profile
  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      const profile = await clipsApi.getCurrentProfile();
      if (!profile || !isMounted) {
        setInitialLoading(false);
        return;
      }
      setCurrentProfileId(profile.id);
    };
    init();
    return () => { isMounted = false; };
  }, []);

  // Load feed + subscribe realtime (stable deps)
  useEffect(() => {
    if (!currentProfileId) return;

    seenClipIdsRef.current.clear();
    feedOffsetRef.current = 0;
    setHasMore(true);
    loadFeed(true);

    const unsubscribe = clipsApi.subscribeRealtime(() => {
      // Debounced refresh - don't reset on every change
    });

    return () => unsubscribe();
  }, [currentProfileId, loadFeed]);

  // Scroll handler
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onScroll = () => {
      const index = Math.round(container.scrollTop / Math.max(container.clientHeight, 1));
      if (index >= 0 && index < clips.length) {
        setCurrentIndex(index);
      }

      const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < container.clientHeight * 1.5;
      if (nearBottom && hasMore && !isLoadingRef.current) {
        loadFeed(false);
      }
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, [clips.length, hasMore, loadFeed]);

  // Video playback control
  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (video) {
        if (index === currentIndex) {
          video.muted = isMuted;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    });
  }, [currentIndex, isMuted]);

  const toggleLike = async (clipId: string) => {
    if (!currentProfileId) return;
    const target = clips.find((c) => c.id === clipId);
    if (!target) return;

    // Optimistic update
    setAllClips((prev) => prev.map((clip) => {
      if (clip.id !== clipId) return clip;
      return {
        ...clip,
        isLiked: !clip.isLiked,
        likesCount: clip.isLiked ? Math.max(clip.likesCount - 1, 0) : clip.likesCount + 1,
      };
    }));

    try {
      await clipsApi.toggleLike(clipId, currentProfileId, target.isLiked);
    } catch {
      // Revert on failure
      setAllClips((prev) => prev.map((clip) => clip.id === clipId ? target : clip));
      toast({ title: "Like failed", description: "Please try again.", variant: "destructive" });
    }
  };

  const openComments = async (clipId: string) => {
    setCommentsClipId(clipId);
    setCommentsOpen(true);
    setComments([]);
    try {
      const data = await clipsApi.getComments(clipId);
      setComments(data);
    } catch {
      toast({ title: "Comments unavailable", variant: "destructive" });
    }
  };

  const submitComment = async () => {
    if (!currentProfileId || !commentsClipId || !commentInput.trim()) return;
    setSubmittingComment(true);

    const optimisticId = `temp-${Date.now()}`;
    const optimistic: ClipComment = {
      id: optimisticId,
      clipId: commentsClipId,
      profileId: currentProfileId,
      content: commentInput.trim(),
      createdAt: new Date().toISOString(),
      author: { id: currentProfileId, username: "you", displayName: "You", avatarUrl: "/placeholder.svg" },
    };

    setComments((prev) => [optimistic, ...prev]);
    setAllClips((prev) => prev.map((c) => c.id === commentsClipId ? { ...c, commentsCount: c.commentsCount + 1 } : c));
    const content = commentInput;
    setCommentInput("");

    try {
      const created = await clipsApi.addComment(commentsClipId, currentProfileId, content);
      setComments((prev) => prev.map((c) => c.id === optimisticId ? created : c));
    } catch {
      setComments((prev) => prev.filter((c) => c.id !== optimisticId));
      setAllClips((prev) => prev.map((c) => c.id === commentsClipId ? { ...c, commentsCount: Math.max(c.commentsCount - 1, 0) } : c));
      toast({ title: "Comment failed", variant: "destructive" });
    } finally {
      setSubmittingComment(false);
    }
  };

  const openShare = (clipId: string) => {
    setShareClipId(clipId);
    setShareOpen(true);
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/clips/${shareClipId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied!" });
      setShareOpen(false);

      // Increment share count
      setAllClips((prev) => prev.map((c) => c.id === shareClipId ? { ...c, sharesCount: c.sharesCount + 1 } : c));
      await clipsApi.shareClip(shareClipId);
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  const handleNativeShare = async () => {
    const url = `${window.location.origin}/clips/${shareClipId}`;
    try {
      await navigator.share({ title: "Check out this clip!", url });
      setShareOpen(false);
      setAllClips((prev) => prev.map((c) => c.id === shareClipId ? { ...c, sharesCount: c.sharesCount + 1 } : c));
      await clipsApi.shareClip(shareClipId);
    } catch {
      // User cancelled share
    }
  };

  const toggleFollow = async (creatorProfileId: string, isFollowing: boolean) => {
    if (!currentProfileId || currentProfileId === creatorProfileId) return;

    setAllClips((prev) => prev.map((clip) => clip.profileId === creatorProfileId ? { ...clip, isFollowing: !isFollowing } : clip));

    try {
      await clipsApi.toggleFollow(currentProfileId, creatorProfileId, isFollowing);
      toast({ title: isFollowing ? "Unfollowed" : "Following!" });
    } catch {
      setAllClips((prev) => prev.map((clip) => clip.profileId === creatorProfileId ? { ...clip, isFollowing } : clip));
      toast({ title: "Follow failed", variant: "destructive" });
    }
  };

  const handleReport = async (clipId: string) => {
    if (!currentProfileId) return;
    try {
      await clipsApi.reportClip(clipId, currentProfileId, "User reported from feed");
      toast({ title: "Reported", description: "We will review this clip." });
    } catch {
      toast({ title: "Report failed", variant: "destructive" });
    }
  };

  const handleBlockCreator = async (creatorProfileId: string) => {
    if (!currentProfileId) return;
    try {
      await clipsApi.blockCreator(currentProfileId, creatorProfileId);
      setAllClips((prev) => prev.filter((clip) => clip.profileId !== creatorProfileId));
      toast({ title: "Creator blocked" });
    } catch {
      toast({ title: "Block failed", variant: "destructive" });
    }
  };

  const uploadClip = async () => {
    if (!currentProfileId || !uploadVideoFile) return;

    const hashtags = uploadHashtags
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => t.startsWith("#") ? t.toLowerCase() : `#${t.toLowerCase()}`);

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
      toast({ title: "Clip uploaded!" });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err?.message || "Could not upload", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  if (initialLoading) return <ClipsSkeleton />;

  return (
    <div className="fixed inset-0 bg-black">
      {/* Top Bar */}
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
        <h1 className="text-white font-bold text-xl">Clips</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMuted((p) => !p)}
            className="p-2 bg-black/40 rounded-full backdrop-blur-sm active:scale-90 transition-transform"
          >
            {isMuted ? <VolumeX size={18} className="text-white" /> : <Volume2 size={18} className="text-white" />}
          </button>
          <button
            onClick={() => setUploadOpen(true)}
            className="p-2 bg-black/40 rounded-full backdrop-blur-sm active:scale-90 transition-transform"
          >
            <Upload size={18} className="text-white" />
          </button>
        </div>
      </div>

      {/* Scrollable clips */}
      <div
        ref={containerRef}
        className="h-full overflow-y-auto snap-y snap-mandatory scrollbar-hide"
      >
        {clips.length === 0 && (
          <div className="h-full flex items-center justify-center text-white/80">
            No clips yet. Be the first creator.
          </div>
        )}

        {clips.map((clip, index) => (
          <div key={clip.id} className="relative h-full flex-shrink-0 snap-start overflow-hidden">
            <video
              ref={(el) => { videoRefs.current[index] = el; }}
              className="absolute inset-0 h-full w-full object-cover"
              src={clip.videoUrl}
              poster={clip.thumbnailUrl || undefined}
              playsInline
              loop
              muted={isMuted}
              preload={index <= currentIndex + 1 ? "auto" : "metadata"}
              onClick={(e) => {
                const v = e.currentTarget;
                v.paused ? v.play().catch(() => {}) : v.pause();
              }}
            />

            <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/70 pointer-events-none" />

            {/* Right-side action buttons */}
            <div className="absolute right-3 bottom-28 flex flex-col items-center gap-5 z-10">
              {/* Avatar */}
              <button
                onClick={() => navigate(`/creator/${clip.profileId}`)}
                className="active:scale-90 transition-transform"
              >
                <img
                  src={clip.author.avatarUrl}
                  alt={clip.author.username}
                  className="w-12 h-12 rounded-full border-2 border-white object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
                />
              </button>

              {/* Like */}
              <button
                onClick={() => toggleLike(clip.id)}
                className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
              >
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200",
                  clip.isLiked ? "bg-red-500 scale-110" : "bg-black/40 backdrop-blur-sm"
                )}>
                  <Heart
                    size={22}
                    className={cn(
                      "transition-all duration-200",
                      clip.isLiked ? "text-white fill-white" : "text-white"
                    )}
                  />
                </div>
                <span className="text-white text-xs font-semibold">
                  {clip.likesCount > 999 ? `${(clip.likesCount / 1000).toFixed(1)}K` : clip.likesCount}
                </span>
              </button>

              {/* Comment */}
              <button
                onClick={() => openComments(clip.id)}
                className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
              >
                <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                  <MessageCircle size={22} className="text-white" />
                </div>
                <span className="text-white text-xs font-semibold">{clip.commentsCount}</span>
              </button>

              {/* Share */}
              <button
                onClick={() => openShare(clip.id)}
                className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
              >
                <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                  <Share size={22} className="text-white" />
                </div>
                <span className="text-white text-xs font-semibold">{clip.sharesCount}</span>
              </button>

              {/* Follow */}
              <button
                onClick={() => toggleFollow(clip.profileId, clip.isFollowing)}
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-all duration-200",
                  clip.isFollowing ? "bg-primary" : "bg-black/40 backdrop-blur-sm"
                )}
              >
                {clip.isFollowing ? <UserMinus size={16} className="text-white" /> : <UserPlus size={16} className="text-white" />}
              </button>

              {/* More options */}
              <div className="relative group">
                <button className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center active:scale-90 transition-transform">
                  <MoreHorizontal size={16} className="text-white" />
                </button>
                <div className="absolute right-12 bottom-0 hidden group-hover:flex flex-col gap-1 bg-black/80 rounded-xl p-2 backdrop-blur-sm min-w-[120px]">
                  <button onClick={() => handleReport(clip.id)} className="text-white text-xs flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg transition-colors">
                    <Flag size={12} /> Report
                  </button>
                  <button onClick={() => handleBlockCreator(clip.profileId)} className="text-white text-xs flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg transition-colors">
                    <Ban size={12} /> Block
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom caption */}
            <div className="absolute bottom-0 left-0 right-16 p-4 text-white z-10">
              <div className="flex items-center gap-2 mb-2">
                <button className="font-semibold" onClick={() => navigate(`/creator/${clip.profileId}`)}>
                  @{clip.author.username}
                </button>
                <span className="text-sm text-white/70">• {new Date(clip.createdAt).toLocaleDateString()}</span>
              </div>
              {clip.caption && <p className="text-sm mb-2 leading-relaxed line-clamp-3">{clip.caption}</p>}
              {clip.hashtags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {clip.hashtags.map((tag, i) => (
                    <span key={i} className="text-sm text-primary/90">{tag}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Upload Clip</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input type="file" accept="video/*" onChange={(e) => setUploadVideoFile(e.target.files?.[0] || null)} />
            <Input type="file" accept="image/*" onChange={(e) => setUploadCoverFile(e.target.files?.[0] || null)} />
            <Textarea value={uploadCaption} onChange={(e) => setUploadCaption(e.target.value)} placeholder="Write a caption..." maxLength={500} />
            <Input value={uploadHashtags} onChange={(e) => setUploadHashtags(e.target.value)} placeholder="#tech #fun" />
            {uploading && <Progress value={uploadProgress} />}
            <Button onClick={uploadClip} disabled={uploading || !uploadVideoFile} className="w-full">
              {uploading ? "Uploading..." : "Publish clip"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Comments Dialog */}
      <Dialog open={commentsOpen} onOpenChange={setCommentsOpen}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader><DialogTitle>Comments</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {comments.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No comments yet. Be the first!</p>}
            {comments.map((comment) => (
              <div key={comment.id} className="flex gap-2 items-start">
                <img
                  src={comment.author.avatarUrl}
                  alt={comment.author.username}
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                  onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
                />
                <div className="flex-1 rounded-xl bg-muted/60 p-2.5">
                  <p className="text-xs font-semibold">@{comment.author.username}</p>
                  <p className="text-sm text-foreground mt-0.5">{comment.content}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {new Date(comment.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2 border-t border-border/30 pt-3">
            <Input
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Write a comment..."
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submitComment(); } }}
            />
            <Button onClick={submitComment} disabled={submittingComment || !commentInput.trim()} size="sm">
              <Send size={16} />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Share Clip</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <button
              onClick={handleCopyLink}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted/60 transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <Copy size={18} className="text-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Copy Link</p>
                <p className="text-xs text-muted-foreground">Copy clip URL to clipboard</p>
              </div>
            </button>

            {typeof navigator.share === "function" && (
              <button
                onClick={handleNativeShare}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted/60 transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                  <Share size={18} className="text-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Share via...</p>
                  <p className="text-xs text-muted-foreground">Send to friends or other apps</p>
                </div>
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Clips;
