import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import {
  Heart, MessageCircle, Share, Volume2, VolumeX, Upload, MoreHorizontal,
  Flag, Ban, UserPlus, UserMinus, Copy, Send, Play, Pause, Bookmark, Disc3,
  Music2, Camera, Square, X, Gauge, Download, ChevronUp, ChevronDown, EyeOff,
} from "lucide-react";
import MusicSearchPicker, { MusicTrack } from "@/components/common/MusicSearchPicker";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";
import { clipsApi, ClipComment, ClipItem } from "@/services/clipsApi";
import { recordLikeAffinity, recordShareAffinity, recordWatchTime } from "@/services/recommendationEngine";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";
import ClipsSkeleton from "@/components/skeletons/ClipsSkeleton";

type FeedTab = "foryou" | "following";

const Clips = () => {
  const { toast } = useToast();
  const { isKidsModeActive } = useKidsMode();
  const navigate = useNavigate();

  const [allClips, setAllClips] = useState<ClipItem[]>([]);
  const [feedTab, setFeedTab] = useState<FeedTab>("foryou");
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [progressPct, setProgressPct] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [currentProfileId, setCurrentProfileId] = useState<string>("");
  const [initialLoading, setInitialLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [moreMenuClipId, setMoreMenuClipId] = useState<string | null>(null);

  // Double-tap heart burst
  const [tapHearts, setTapHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  const lastTapRef = useRef<number>(0);

  // Upload & Camera Record states
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadVideoFile, setUploadVideoFile] = useState<File | null>(null);
  const [uploadVideoPreview, setUploadVideoPreview] = useState<string | null>(null);
  const [uploadCoverFile, setUploadCoverFile] = useState<File | null>(null);
  const [uploadCaption, setUploadCaption] = useState("");
  const [uploadHashtags, setUploadHashtags] = useState("");
  const [uploadMusic, setUploadMusic] = useState<MusicTrack | null>(null);
  const [showClipMusicPicker, setShowClipMusicPicker] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [cameraMode, setCameraMode] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const recVideoRef = useRef<HTMLVideoElement>(null);
  const recStreamRef = useRef<MediaStream | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsClipId, setCommentsClipId] = useState<string>("");
  const [comments, setComments] = useState<ClipComment[]>([]);
  const [commentInput, setCommentInput] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareClipId, setShareClipId] = useState<string>("");

  const [songModalClip, setSongModalClip] = useState<ClipItem | null>(null);
  const [songModalPlaying, setSongModalPlaying] = useState(false);
  const songModalAudioRef = useRef<HTMLAudioElement | null>(null);
  const clipAudioRef = useRef<HTMLAudioElement | null>(null);
  const [downloadingClipId, setDownloadingClipId] = useState<string | null>(null);

  const clips = useMemo(() => {
    let list = allClips;
    if (isKidsModeActive) {
      list = list.filter((clip) => isContentSafeForKids(clip.caption));
    }
    if (feedTab === "following") {
      list = list.filter((clip) => clip.isFollowing);
    }
    if (activeHashtag) {
      const tagLower = activeHashtag.toLowerCase();
      list = list.filter((clip) =>
        clip.hashtags.some((h) => h.toLowerCase() === tagLower)
      );
    }
    return list;
  }, [allClips, isKidsModeActive, feedTab, activeHashtag]);

  const containerRef = useRef<HTMLDivElement>(null);
  const seenClipIdsRef = useRef<Set<string>>(new Set());
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const feedOffsetRef = useRef(0);
  const isLoadingRef = useRef(false);

  const loadFeed = useCallback(
    async (reset = false) => {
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
    },
    [currentProfileId, toast]
  );

  // Init profile & saved clips
  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      const profile = await clipsApi.getCurrentProfile();
      if (!profile || !isMounted) {
        setInitialLoading(false);
        return;
      }
      setCurrentProfileId(profile.id);
      try {
        const raw = localStorage.getItem(`filos_saved_clips_${profile.id}`);
        if (raw) setSavedIds(JSON.parse(raw));
      } catch {
        // ignore
      }
    };
    init();
    return () => {
      isMounted = false;
    };
  }, []);

  // Load feed + subscribe realtime
  useEffect(() => {
    if (!currentProfileId) return;

    seenClipIdsRef.current.clear();
    feedOffsetRef.current = 0;
    setHasMore(true);
    loadFeed(true);

    const unsubscribe = clipsApi.subscribeRealtime(() => {
      // Non-disruptive realtime hook
    });

    return () => unsubscribe();
  }, [currentProfileId, loadFeed]);

  // Scroll handler
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onScroll = () => {
      const index = Math.round(container.scrollTop / Math.max(container.clientHeight, 1));
      if (index >= 0 && index < clips.length && index !== currentIndex) {
        setCurrentIndex(index);
        setIsPaused(false);
        setProgressPct(0);
        setMoreMenuClipId(null);
      }

      const nearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        container.clientHeight * 1.5;
      if (nearBottom && hasMore && !isLoadingRef.current) {
        loadFeed(false);
      }
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, [clips.length, currentIndex, hasMore, loadFeed]);

  // Video playback & speed control
  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (!video) return;
      if (index === currentIndex) {
        video.muted = isMuted;
        video.playbackRate = playbackRate;
        if (isPaused) video.pause();
        else video.play().catch(() => {});
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });
  }, [currentIndex, isMuted, isPaused, playbackRate, clips.length]);

  // Keyboard shortcuts (ArrowUp/ArrowDown/Space/M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (uploadOpen || commentsOpen || shareOpen) return;
      const container = containerRef.current;
      if (!container) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        container.scrollBy({ top: container.clientHeight, behavior: "smooth" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        container.scrollBy({ top: -container.clientHeight, behavior: "smooth" });
      } else if (e.key === " ") {
        e.preventDefault();
        setIsPaused((p) => !p);
      } else if (e.key.toLowerCase() === "m") {
        setIsMuted((m) => !m);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [uploadOpen, commentsOpen, shareOpen]);

  // Camera recording timer
  useEffect(() => {
    if (!recording) {
      setRecSeconds(0);
      return;
    }
    const t = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const stopCamera = useCallback(() => {
    recStreamRef.current?.getTracks().forEach((t) => t.stop());
    recStreamRef.current = null;
    setCameraMode(false);
    setRecording(false);
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: true,
      });
      recStreamRef.current = stream;
      setCameraMode(true);
      setTimeout(() => {
        if (recVideoRef.current) recVideoRef.current.srcObject = stream;
      }, 60);
    } catch {
      toast({
        title: "Camera permission needed",
        description: "Allow camera & mic access to record a clip.",
        variant: "destructive",
      });
    }
  };

  const toggleRecordClip = () => {
    if (recording) {
      mediaRecRef.current?.stop();
      setRecording(false);
      return;
    }
    const stream = recStreamRef.current;
    if (!stream) return;
    const rec = new MediaRecorder(stream);
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const recorded = new File([blob], `clip-${Date.now()}.webm`, { type: "video/webm" });
      setUploadVideoFile(recorded);
      setUploadVideoPreview(URL.createObjectURL(recorded));
      stopCamera();
    };
    rec.start();
    mediaRecRef.current = rec;
    setRecording(true);
  };

  const toggleLike = async (clipId: string, forceLikeOnly = false) => {
    if (!currentProfileId) return;
    const target = clips.find((c) => c.id === clipId);
    if (!target) return;
    if (forceLikeOnly && target.isLiked) return;

    setAllClips((prev) =>
      prev.map((clip) => {
        if (clip.id !== clipId) return clip;
        return {
          ...clip,
          isLiked: !clip.isLiked,
          likesCount: clip.isLiked ? Math.max(clip.likesCount - 1, 0) : clip.likesCount + 1,
        };
      })
    );

    try {
      await clipsApi.toggleLike(clipId, currentProfileId, target.isLiked);
      if (!target.isLiked) {
        recordLikeAffinity(currentProfileId, target.hashtags, target.caption, target.musicTitle);
      }
    } catch {
      setAllClips((prev) => prev.map((clip) => (clip.id === clipId ? target : clip)));
      toast({ title: "Like failed", description: "Please try again.", variant: "destructive" });
    }
  };

  const handleVideoTap = (e: React.MouseEvent<HTMLVideoElement>, clipId: string) => {
    const now = Date.now();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (now - lastTapRef.current < 280) {
      // Double tap -> heart burst + like
      const id = now + Math.random();
      setTapHearts((prev) => [...prev.slice(-6), { id, x, y }]);
      setTimeout(() => setTapHearts((prev) => prev.filter((h) => h.id !== id)), 850);
      toggleLike(clipId, true);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      setIsPaused((p) => !p);
    }
  };

  const toggleSaveClip = (clipId: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(clipId);
      const next = exists ? prev.filter((id) => id !== clipId) : [clipId, ...prev];
      try {
        if (currentProfileId) {
          localStorage.setItem(`filos_saved_clips_${currentProfileId}`, JSON.stringify(next));
        }
      } catch {
        // ignore
      }
      toast({ title: exists ? "Removed from Saved" : "Saved to Favorites" });
      return next;
    });
  };

  const cycleSpeed = () => {
    setPlaybackRate((r) => (r === 1 ? 1.5 : r === 1.5 ? 2 : 1));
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
    setAllClips((prev) =>
      prev.map((c) => (c.id === commentsClipId ? { ...c, commentsCount: c.commentsCount + 1 } : c))
    );
    const content = commentInput;
    setCommentInput("");

    try {
      const created = await clipsApi.addComment(commentsClipId, currentProfileId, content);
      setComments((prev) => prev.map((c) => (c.id === optimisticId ? created : c)));
    } catch {
      setComments((prev) => prev.filter((c) => c.id !== optimisticId));
      setAllClips((prev) =>
        prev.map((c) =>
          c.id === commentsClipId ? { ...c, commentsCount: Math.max(c.commentsCount - 1, 0) } : c
        )
      );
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
      const sharedClip = clips.find((c) => c.id === shareClipId) || allClips.find((c) => c.id === shareClipId);
      if (sharedClip) recordShareAffinity(currentProfileId, sharedClip.hashtags, sharedClip.caption, sharedClip.musicTitle);
      setShareOpen(false);
      setAllClips((prev) =>
        prev.map((c) => (c.id === shareClipId ? { ...c, sharesCount: c.sharesCount + 1 } : c))
      );
      await clipsApi.shareClip(shareClipId);
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  const handleNativeShare = async () => {
    const url = `${window.location.origin}/clips/${shareClipId}`;
    try {
      await navigator.share({ title: "Check out this clip!", url });
      const sharedClip = clips.find((c) => c.id === shareClipId) || allClips.find((c) => c.id === shareClipId);
      if (sharedClip) recordShareAffinity(currentProfileId, sharedClip.hashtags, sharedClip.caption, sharedClip.musicTitle);
      setShareOpen(false);
      setAllClips((prev) =>
        prev.map((c) => (c.id === shareClipId ? { ...c, sharesCount: c.sharesCount + 1 } : c))
      );
      await clipsApi.shareClip(shareClipId);
    } catch {
      // User cancelled share
    }
  };

  const toggleFollow = async (creatorProfileId: string, isFollowing: boolean) => {
    if (!currentProfileId || currentProfileId === creatorProfileId) return;

    setAllClips((prev) =>
      prev.map((clip) =>
        clip.profileId === creatorProfileId ? { ...clip, isFollowing: !isFollowing } : clip
      )
    );

    try {
      await clipsApi.toggleFollow(currentProfileId, creatorProfileId, isFollowing);
      toast({ title: isFollowing ? "Unfollowed" : "Following!" });
    } catch {
      setAllClips((prev) =>
        prev.map((clip) => (clip.profileId === creatorProfileId ? { ...clip, isFollowing } : clip))
      );
      toast({ title: "Follow failed", variant: "destructive" });
    }
  };

  const handleReport = async (clipId: string) => {
    if (!currentProfileId) return;
    setMoreMenuClipId(null);
    try {
      await clipsApi.reportClip(clipId, currentProfileId, "User reported from feed");
      toast({ title: "Reported", description: "We will review this clip." });
    } catch {
      toast({ title: "Report failed", variant: "destructive" });
    }
  };

  const handleBlockCreator = async (creatorProfileId: string) => {
    if (!currentProfileId) return;
    setMoreMenuClipId(null);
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
      .map((t) => (t.startsWith("#") ? t.toLowerCase() : `#${t.toLowerCase()}`));

    setUploading(true);
    setUploadProgress(0);

    try {
      const created = await clipsApi.uploadClip({
        profileId: currentProfileId,
        videoFile: uploadVideoFile,
        coverFile: uploadCoverFile || undefined,
        caption: uploadCaption,
        hashtags,
        musicTitle: uploadMusic?.title || null,
        musicArtist: uploadMusic?.artist || null,
        musicCover: uploadMusic?.coverUrl || null,
        musicPreviewUrl: uploadMusic?.previewUrl || null,
        onProgress: setUploadProgress,
      });

      setAllClips((prev) => [created, ...prev]);
      seenClipIdsRef.current.add(created.id);
      setUploadOpen(false);
      setUploadVideoFile(null);
      setUploadVideoPreview(null);
      setUploadCoverFile(null);
      setUploadCaption("");
      setUploadHashtags("");
      setUploadMusic(null);
      setShowClipMusicPicker(false);
      toast({ title: "Clip uploaded!" });
    } catch (err: any) {
      toast({
        title: "Upload failed",
        description: err?.message || "Could not upload",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const scrollToIndex = useCallback((nextIdx: number) => {
    const el = containerRef.current;
    if (!el || nextIdx < 0 || nextIdx >= clips.length) return;
    el.scrollTo({ top: nextIdx * el.clientHeight, behavior: "smooth" });
  }, [clips.length]);

  // Keyboard navigation (Up/Down, Space, M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || uploadOpen || commentsOpen || shareOpen || songModalClip) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        scrollToIndex(currentIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        scrollToIndex(currentIndex - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        const v = videoRefs.current[currentIndex];
        if (v) {
          if (v.paused) { v.play().catch(() => {}); setIsPaused(false); }
          else { v.pause(); setIsPaused(true); }
        }
      } else if (e.key.toLowerCase() === "m") {
        setIsMuted((m) => !m);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentIndex, scrollToIndex, uploadOpen, commentsOpen, shareOpen, songModalClip]);

  // Track watchtime per category/genre for recommendation engine
  const currentClip = clips[currentIndex];
  useEffect(() => {
    if (!currentClip || isPaused || !currentProfileId) return;
    const startedAt = Date.now();
    return () => {
      const elapsedSec = (Date.now() - startedAt) / 1000;
      recordWatchTime(currentProfileId, currentClip.hashtags, currentClip.caption, elapsedSec, currentClip.musicTitle);
    };
  }, [currentClip?.id, isPaused, currentProfileId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync attached song audio preview with current unmuted playing clip
  useEffect(() => {
    if (clipAudioRef.current) {
      clipAudioRef.current.pause();
      clipAudioRef.current = null;
    }
    if (!currentClip?.musicPreviewUrl || isPaused || isMuted || songModalClip) return;
    const audio = new Audio(currentClip.musicPreviewUrl);
    audio.volume = 0.55;
    audio.loop = true;
    audio.play().catch(() => {});
    clipAudioRef.current = audio;
    return () => {
      audio.pause();
      clipAudioRef.current = null;
    };
  }, [currentClip?.id, currentClip?.musicPreviewUrl, isPaused, isMuted, songModalClip]);

  // Cleanup song modal audio on close
  useEffect(() => {
    if (!songModalClip && songModalAudioRef.current) {
      songModalAudioRef.current.pause();
      songModalAudioRef.current = null;
      setSongModalPlaying(false);
    }
  }, [songModalClip]);

  const toggleSongModalPreview = () => {
    if (!songModalClip?.musicPreviewUrl) return;
    if (songModalPlaying && songModalAudioRef.current) {
      songModalAudioRef.current.pause();
      setSongModalPlaying(false);
      return;
    }
    if (songModalAudioRef.current) songModalAudioRef.current.pause();
    const audio = new Audio(songModalClip.musicPreviewUrl);
    audio.volume = 0.7;
    audio.onended = () => setSongModalPlaying(false);
    audio.play().then(() => setSongModalPlaying(true)).catch(() => setSongModalPlaying(false));
    songModalAudioRef.current = audio;
  };

  const handleDownloadClip = async (clip: ClipItem) => {
    setMoreMenuClipId(null);
    setDownloadingClipId(clip.id);
    toast({ title: "Downloading clip..." });
    try {
      const res = await fetch(clip.videoUrl);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `filos-clip-${clip.author.username}-${clip.id.slice(0, 6)}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: "Clip downloaded!" });
    } catch {
      window.open(clip.videoUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingClipId(null);
    }
  };

  const handleNotInterested = (clipId: string) => {
    setMoreMenuClipId(null);
    setAllClips((prev) => prev.filter((c) => c.id !== clipId));
    toast({ title: "Got it", description: "We'll show fewer clips like this." });
  };

  if (initialLoading) return <ClipsSkeleton />;

  return (
    <div className="fixed inset-0 bg-black select-none">
      {/* Top Bar: Following / For You Switcher + Speed + Mute + Upload */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 max-w-md mx-auto">
        <div className="flex items-center gap-3">
          {(["following", "foryou"] as FeedTab[]).map((t) => (
            <button
              key={t}
              onClick={() => {
                setFeedTab(t);
                setCurrentIndex(0);
                containerRef.current?.scrollTo({ top: 0 });
              }}
              className={cn(
                "relative pb-1 text-sm font-bold transition-colors",
                feedTab === t ? "text-white" : "text-white/55 hover:text-white/80"
              )}
            >
              {t === "following" ? "Following" : "For You"}
              {feedTab === t && (
                <span className="absolute left-1/2 -translate-x-1/2 bottom-0 w-6 h-[2.5px] rounded-full bg-white" />
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {activeHashtag && (
            <button
              onClick={() => setActiveHashtag(null)}
              className="px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-[11px] font-bold flex items-center gap-1"
            >
              <span>{activeHashtag}</span>
              <X size={11} />
            </button>
          )}
          <button
            onClick={cycleSpeed}
            title="Playback speed"
            className="px-2.5 py-1.5 bg-black/45 rounded-full backdrop-blur-sm text-white text-[11px] font-bold flex items-center gap-1 active:scale-90 transition-transform"
          >
            <Gauge size={13} />
            <span>{playbackRate}x</span>
          </button>
          <button
            onClick={() => setIsMuted((p) => !p)}
            aria-label={isMuted ? "Unmute" : "Mute"}
            className="p-2 bg-black/45 rounded-full backdrop-blur-sm active:scale-90 transition-transform"
          >
            {isMuted ? <VolumeX size={17} className="text-white" /> : <Volume2 size={17} className="text-white" />}
          </button>
          <button
            onClick={() => setUploadOpen(true)}
            aria-label="Create clip"
            className="p-2 bg-primary rounded-full backdrop-blur-sm active:scale-90 transition-transform"
          >
            <Upload size={17} className="text-primary-foreground" />
          </button>
        </div>
      </div>

      {/* Scrollable Vertical Feed */}
      <div
        ref={containerRef}
        className="h-full overflow-y-auto snap-y snap-mandatory scrollbar-hide max-w-md mx-auto relative"
      >
        {clips.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-white/80 px-6 text-center">
            <p className="font-semibold">
              {feedTab === "following"
                ? "No clips from creators you follow yet."
                : activeHashtag
                ? `No clips found for ${activeHashtag}`
                : "No clips yet. Be the first creator."}
            </p>
            {(feedTab === "following" || activeHashtag) && (
              <button
                onClick={() => {
                  setFeedTab("foryou");
                  setActiveHashtag(null);
                }}
                className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold"
              >
                Back to For You
              </button>
            )}
          </div>
        )}

        {clips.map((clip, index) => {
          const isSaved = savedIds.includes(clip.id);
          const isCurrent = index === currentIndex;

          return (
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
                onTimeUpdate={(e) => {
                  if (!isCurrent) return;
                  const v = e.currentTarget;
                  if (v.duration > 0) {
                    setProgressPct((v.currentTime / v.duration) * 100);
                  }
                }}
                onClick={(e) => handleVideoTap(e, clip.id)}
              />

              {/* Scrim */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/80 pointer-events-none" />

              {/* Center Pause Icon */}
              {isCurrent && isPaused && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                  <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center">
                    <Play size={30} className="text-white fill-white ml-1" />
                  </div>
                </div>
              )}

              {/* Double-Tap Heart Burst */}
              {tapHearts.map((h) => (
                <div
                  key={h.id}
                  className="absolute pointer-events-none z-30 animate-ping"
                  style={{ left: h.x - 28, top: h.y - 28 }}
                >
                  <Heart size={56} className="text-rose-500 fill-rose-500 drop-shadow-xl" />
                </div>
              ))}

              {/* Right-Side Action Stack */}
              <div className="absolute right-3 bottom-24 flex flex-col items-center gap-4 z-10">
                {/* Creator Avatar + Quick Follow Badge */}
                <div className="relative mb-1">
                  <button
                    onClick={() => navigate(`/creator/${clip.profileId}`)}
                    className="active:scale-90 transition-transform"
                  >
                    <img
                      src={clip.author.avatarUrl}
                      alt={clip.author.username}
                      className="w-12 h-12 rounded-full border-2 border-white object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                  </button>
                  {currentProfileId !== clip.profileId && (
                    <button
                      onClick={() => toggleFollow(clip.profileId, clip.isFollowing)}
                      aria-label={clip.isFollowing ? "Unfollow" : "Follow"}
                      className={cn(
                        "absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center shadow-md",
                        clip.isFollowing ? "bg-emerald-500" : "bg-rose-500"
                      )}
                    >
                      {clip.isFollowing ? (
                        <UserMinus size={11} className="text-white" />
                      ) : (
                        <UserPlus size={11} className="text-white" />
                      )}
                    </button>
                  )}
                </div>

                {/* Like */}
                <button
                  onClick={() => toggleLike(clip.id)}
                  className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
                >
                  <div
                    className={cn(
                      "w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200",
                      clip.isLiked ? "bg-rose-500 scale-110" : "bg-black/45 backdrop-blur-sm"
                    )}
                  >
                    <Heart
                      size={22}
                      className={cn("text-white", clip.isLiked && "fill-white")}
                    />
                  </div>
                  <span className="text-white text-xs font-bold">
                    {clip.likesCount > 999
                      ? `${(clip.likesCount / 1000).toFixed(1)}K`
                      : clip.likesCount}
                  </span>
                </button>

                {/* Comment */}
                <button
                  onClick={() => openComments(clip.id)}
                  className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
                >
                  <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center">
                    <MessageCircle size={22} className="text-white" />
                  </div>
                  <span className="text-white text-xs font-bold">{clip.commentsCount}</span>
                </button>

                {/* Save / Bookmark */}
                <button
                  onClick={() => toggleSaveClip(clip.id)}
                  className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
                >
                  <div
                    className={cn(
                      "w-11 h-11 rounded-full flex items-center justify-center transition-colors",
                      isSaved ? "bg-amber-400 text-black" : "bg-black/45 backdrop-blur-sm text-white"
                    )}
                  >
                    <Bookmark size={20} className={isSaved ? "fill-black" : ""} />
                  </div>
                  <span className="text-white text-[10px] font-bold">
                    {isSaved ? "Saved" : "Save"}
                  </span>
                </button>

                {/* Share */}
                <button
                  onClick={() => openShare(clip.id)}
                  className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
                >
                  <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center">
                    <Share size={21} className="text-white" />
                  </div>
                  <span className="text-white text-xs font-bold">{clip.sharesCount}</span>
                </button>

                {/* More options (click-toggle for mobile + desktop) */}
                <div className="relative">
                  <button
                    onClick={() =>
                      setMoreMenuClipId((prev) => (prev === clip.id ? null : clip.id))
                    }
                    className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center active:scale-90 transition-transform"
                  >
                    <MoreHorizontal size={16} className="text-white" />
                  </button>
                  {moreMenuClipId === clip.id && (
                    <div className="absolute right-12 bottom-0 flex flex-col gap-1 bg-black/90 border border-white/15 rounded-xl p-2 backdrop-blur-md min-w-[150px] shadow-xl">
                      <button
                        onClick={() => handleDownloadClip(clip)}
                        disabled={downloadingClipId === clip.id}
                        className="text-white text-xs flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Download size={12} /> {downloadingClipId === clip.id ? "Downloading..." : "Download"}
                      </button>
                      <button
                        onClick={() => {
                          setMoreMenuClipId(null);
                          navigator.clipboard.writeText(`${window.location.origin}/clips/${clip.id}`).then(() => toast({ title: "Link copied!" }));
                        }}
                        className="text-white text-xs flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Copy size={12} /> Copy link
                      </button>
                      <button
                        onClick={() => handleNotInterested(clip.id)}
                        className="text-white text-xs flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <EyeOff size={12} /> Not interested
                      </button>
                      <button
                        onClick={() => handleReport(clip.id)}
                        className="text-white text-xs flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Flag size={12} /> Report
                      </button>
                      <button
                        onClick={() => handleBlockCreator(clip.profileId)}
                        className="text-rose-400 text-xs flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Ban size={12} /> Block
                      </button>
                    </div>
                  )}
                </div>

                {/* Spinning Vinyl / Sound Disc (clickable to view song) */}
                <button
                  type="button"
                  onClick={() => setSongModalClip(clip)}
                  title="View sound"
                  className={cn(
                    "w-10 h-10 rounded-full bg-gradient-to-tr from-zinc-900 to-zinc-700 border-2 border-white/30 flex items-center justify-center shadow-lg overflow-hidden active:scale-90 transition-transform",
                    isCurrent && !isPaused && "animate-spin"
                  )}
                  style={{ animationDuration: "4s" }}
                >
                  {clip.musicCover ? (
                    <img src={clip.musicCover} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Disc3 size={18} className="text-white/90" />
                  )}
                </button>
              </div>

              {/* Bottom Caption, Hashtags & Audio Info (above MobileNavigation) */}
              <div className="absolute bottom-[74px] left-0 right-16 px-4 text-white z-10 space-y-1.5">
                <div className="flex items-center gap-2">
                  <button
                    className="font-extrabold text-sm hover:underline"
                    onClick={() => navigate(`/creator/${clip.profileId}`)}
                  >
                    @{clip.author.username}
                  </button>
                  <span className="text-xs text-white/65">
                    • {new Date(clip.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {clip.caption && (
                  <p className="text-xs sm:text-sm leading-snug line-clamp-2 text-white/95">
                    {clip.caption}
                  </p>
                )}
                {clip.hashtags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {clip.hashtags.map((tag, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveHashtag(tag)}
                        className="text-xs font-bold text-lime-300 hover:underline"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setSongModalClip(clip)}
                  className="flex items-center gap-1.5 text-[11px] text-white/90 pt-0.5 hover:underline max-w-full text-left"
                >
                  <Music2 size={12} className="shrink-0" />
                  <span className="truncate">
                    {clip.musicTitle
                      ? `${clip.musicTitle}${clip.musicArtist ? ` · ${clip.musicArtist}` : ""}`
                      : `Original sound · @${clip.author.username}`}
                  </span>
                </button>
              </div>

              {/* Interactive Video Scrubber Bar */}
              {isCurrent && (
                <div
                  onClick={(e) => {
                    const v = videoRefs.current[index];
                    if (!v || !v.duration) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    v.currentTime = pct * v.duration;
                    setProgressPct(pct * 100);
                  }}
                  className="absolute bottom-[64px] inset-x-0 h-2.5 flex items-end cursor-pointer z-20 group"
                >
                  <div className="w-full h-[3px] group-hover:h-[5px] bg-white/25 transition-all">
                    <div
                      className="h-full bg-white transition-all duration-75"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Prev / Next Clip Arrows */}
      {clips.length > 1 && (
        <div className="hidden md:flex flex-col gap-2 fixed right-6 top-1/2 -translate-y-1/2 z-20">
          <button
            type="button"
            onClick={() => scrollToIndex(currentIndex - 1)}
            disabled={currentIndex === 0}
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-md disabled:opacity-30 transition-all"
            aria-label="Previous clip"
          >
            <ChevronUp size={20} />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(currentIndex + 1)}
            disabled={currentIndex >= clips.length - 1}
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-md disabled:opacity-30 transition-all"
            aria-label="Next clip"
          >
            <ChevronDown size={20} />
          </button>
        </div>
      )}

      {/* Upload / Record Clip Dialog */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(val) => {
          if (!val) stopCamera();
          setUploadOpen(val);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Clip</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {cameraMode ? (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-[9/14] max-h-72 mx-auto">
                <video
                  ref={recVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover -scale-x-100"
                />
                {recording && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-red-600 text-white text-xs font-bold animate-pulse">
                    REC 00:{String(recSeconds).padStart(2, "0")}
                  </span>
                )}
                <div className="absolute bottom-3 inset-x-0 flex justify-center gap-3">
                  <Button
                    type="button"
                    variant={recording ? "destructive" : "default"}
                    onClick={toggleRecordClip}
                    className="rounded-full"
                  >
                    {recording ? <Square size={16} className="mr-1.5" /> : <Camera size={16} className="mr-1.5" />}
                    {recording ? "Stop Recording" : "Start Recording (10–60s)"}
                  </Button>
                  <Button type="button" variant="secondary" onClick={stopCamera} className="rounded-full">
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {uploadVideoPreview && (
                  <video
                    src={uploadVideoPreview}
                    controls
                    className="w-full max-h-56 rounded-xl bg-black object-contain"
                  />
                )}
                <div className="flex gap-2">
                  <Input
                    type="file"
                    accept="video/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setUploadVideoFile(f);
                      setUploadVideoPreview(f ? URL.createObjectURL(f) : null);
                    }}
                  />
                  <Button type="button" variant="outline" onClick={startCamera} className="shrink-0 gap-1.5">
                    <Camera size={16} />
                    <span>Record</span>
                  </Button>
                </div>
              </>
            )}

            <Input
              type="file"
              accept="image/*"
              onChange={(e) => setUploadCoverFile(e.target.files?.[0] || null)}
              title="Optional cover image"
            />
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
            <div className="rounded-xl border border-border/60 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <Music2 size={14} /> Add sound / music
                </span>
                <button
                  type="button"
                  onClick={() => setShowClipMusicPicker((v) => !v)}
                  className="text-xs font-semibold text-primary hover:opacity-80"
                >
                  {showClipMusicPicker ? "Close" : uploadMusic ? "Change" : "Choose song"}
                </button>
              </div>
              {uploadMusic && (
                <div className="flex items-center gap-2 p-1.5 rounded-lg bg-muted/60">
                  {uploadMusic.coverUrl && (
                    <img src={uploadMusic.coverUrl} alt="" className="w-8 h-8 rounded object-cover shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">{uploadMusic.title}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{uploadMusic.artist}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadMusic(null)}
                    className="p-1 text-muted-foreground hover:text-destructive"
                    aria-label="Remove song"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
              {showClipMusicPicker && (
                <MusicSearchPicker
                  selectedTitle={uploadMusic?.title}
                  selectedArtist={uploadMusic?.artist}
                  onSelect={(track) => {
                    setUploadMusic(track);
                    setShowClipMusicPicker(false);
                  }}
                  onClear={() => {
                    setUploadMusic(null);
                    setShowClipMusicPicker(false);
                  }}
                  maxHeightClass="max-h-44"
                />
              )}
            </div>
            {uploading && <Progress value={uploadProgress} />}
            <Button
              onClick={uploadClip}
              disabled={uploading || !uploadVideoFile}
              className="w-full"
            >
              {uploading ? `Uploading ${uploadProgress}%...` : "Publish clip"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Comments Dialog */}
      <Dialog open={commentsOpen} onOpenChange={setCommentsOpen}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Comments</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {comments.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No comments yet. Be the first!
              </p>
            )}
            {comments.map((comment) => (
              <div key={comment.id} className="flex gap-2 items-start">
                <img
                  src={comment.author.avatarUrl}
                  alt={comment.author.username}
                  className="w-8 h-8 rounded-full object-cover shrink-0 cursor-pointer"
                  onClick={() => navigate(`/creator/${comment.profileId}`)}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/placeholder.svg";
                  }}
                />
                <div className="flex-1 rounded-xl bg-muted/60 p-2.5">
                  <button
                    onClick={() => navigate(`/creator/${comment.profileId}`)}
                    className="text-xs font-semibold hover:underline"
                  >
                    @{comment.author.username}
                  </button>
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
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submitComment();
                }
              }}
            />
            <Button
              onClick={submitComment}
              disabled={submittingComment || !commentInput.trim()}
              size="sm"
            >
              <Send size={16} />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Share Clip</DialogTitle>
          </DialogHeader>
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

            <button
              onClick={() => {
                const target = clips.find((c) => c.id === shareClipId) || allClips.find((c) => c.id === shareClipId);
                if (target) {
                  setShareOpen(false);
                  handleDownloadClip(target);
                }
              }}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted/60 transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <Download size={18} className="text-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Download Clip</p>
                <p className="text-xs text-muted-foreground">Save video to your device</p>
              </div>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Song / Audio Details Sheet (TikTok / Reels style) */}
      <Dialog open={!!songModalClip} onOpenChange={(o) => { if (!o) setSongModalClip(null); }}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Music2 size={18} className="text-primary" />
              <span>Clip Audio</span>
            </DialogTitle>
          </DialogHeader>
          {songModalClip && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-secondary/50">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-muted flex items-center justify-center shrink-0">
                  {songModalClip.musicCover ? (
                    <img src={songModalClip.musicCover} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Disc3 size={24} className="text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">
                    {songModalClip.musicTitle || `Original sound`}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {songModalClip.musicArtist || `@${songModalClip.author.username}`}
                  </p>
                </div>
                {songModalClip.musicPreviewUrl && (
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="rounded-full shrink-0"
                    onClick={toggleSongModalPreview}
                    aria-label={songModalPlaying ? "Pause preview" : "Play preview"}
                  >
                    {songModalPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                  </Button>
                )}
              </div>

              <div className="flex gap-2">
                {songModalClip.musicTitle && (
                  <Button
                    type="button"
                    className="flex-1 rounded-xl"
                    onClick={() => {
                      setUploadMusic({
                        id: songModalClip.id,
                        title: songModalClip.musicTitle!,
                        artist: songModalClip.musicArtist || "",
                        coverUrl: songModalClip.musicCover || "",
                        previewUrl: songModalClip.musicPreviewUrl || undefined,
                      });
                      setSongModalClip(null);
                      setUploadOpen(true);
                    }}
                  >
                    <Music2 size={15} className="mr-1.5" />
                    Use this audio
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 rounded-xl"
                  onClick={() => {
                    const pid = songModalClip.profileId;
                    setSongModalClip(null);
                    navigate(`/creator/${pid}`);
                  }}
                >
                  View creator
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Clips;
