import { useState, useEffect, useCallback, useRef } from "react";
import Header from "@/components/layout/Header";
import { Heart, MessageCircle, Share2, Bookmark, BookmarkCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { postsApi, PostItem } from "@/services/postsApi";
import PostsSkeleton from "@/components/skeletons/PostsSkeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const Post = () => {
  const { toast } = useToast();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    postsApi.getCurrentProfileId().then(setProfileId);
  }, []);

  const loadPosts = useCallback(async (reset = false) => {
    if (!profileId) return;
    const o = reset ? 0 : offset;
    if (!reset && loadingMore) return;

    if (reset) setLoading(true);
    else setLoadingMore(true);

    try {
      const data = await postsApi.getFeed(profileId, 20, o);
      if (data.length < 20) setHasMore(false);
      if (reset) {
        setPosts(data);
        setOffset(data.length);
      } else {
        setPosts(prev => {
          const map = new Map(prev.map(p => [p.id, p]));
          data.forEach(p => map.set(p.id, p));
          return Array.from(map.values());
        });
        setOffset(o + data.length);
      }
    } catch {
      toast({ title: "Error", description: "Could not load posts", variant: "destructive" });
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [profileId, offset, loadingMore, toast]);

  useEffect(() => {
    if (profileId) loadPosts(true);
  }, [profileId]);

  // Infinite scroll via IntersectionObserver
  useEffect(() => {
    if (!sentinelRef.current) return;
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
        loadPosts(false);
      }
    }, { threshold: 0.1 });
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loading, loadPosts]);

  const toggleLike = async (post: PostItem) => {
    if (!profileId) return;
    setPosts(prev => prev.map(p => p.id === post.id ? { ...p, isLiked: !p.isLiked, likesCount: p.isLiked ? p.likesCount - 1 : p.likesCount + 1 } : p));
    try {
      await postsApi.toggleLike(post.id, profileId, post.isLiked);
    } catch {
      setPosts(prev => prev.map(p => p.id === post.id ? post : p));
    }
  };

  const toggleSave = async (post: PostItem) => {
    if (!profileId) return;
    setPosts(prev => prev.map(p => p.id === post.id ? { ...p, isSaved: !p.isSaved } : p));
    try {
      await postsApi.toggleSave(post.id, profileId, post.isSaved);
      toast({ title: post.isSaved ? "Removed from saved" : "Saved!" });
    } catch {
      setPosts(prev => prev.map(p => p.id === post.id ? post : p));
    }
  };

  const handleShare = async (post: PostItem) => {
    const url = `${window.location.origin}/post/${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: post.caption || "Check this out", url });
      } else {
        await navigator.clipboard.writeText(url);
      }
      toast({ title: "Link copied!" });
    } catch {}
  };

  if (loading) return <PostsSkeleton />;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header title="Explore" showNotifications={false} showMessages={false} showGlobal={false} />

      <div className="flex-1 overflow-y-auto pb-20 px-2 pt-2">
        {/* Masonry grid */}
        <div className="columns-2 md:columns-3 lg:columns-4 gap-2 space-y-2">
          {posts.filter(p => p.mediaUrl || p.postType === 'thought').map((post) => (
            <div
              key={post.id}
              className="break-inside-avoid cursor-pointer group"
              onClick={() => setSelectedPost(post)}
            >
              <div className="rounded-xl overflow-hidden bg-card border border-border/20 shadow-sm hover:shadow-md transition-shadow">
                {/* Media */}
                {post.mediaUrl && post.postType !== 'thought' && (
                  <div className="relative">
                    {post.postType === 'clip' ? (
                      <video
                        src={post.mediaUrl}
                        className="w-full object-cover"
                        style={{ maxHeight: 300 }}
                        muted
                        playsInline
                        preload="metadata"
                        onMouseEnter={e => (e.target as HTMLVideoElement).play().catch(() => {})}
                        onMouseLeave={e => { const v = e.target as HTMLVideoElement; v.pause(); v.currentTime = 0; }}
                      />
                    ) : (
                      <img
                        src={post.mediaUrl}
                        alt={post.caption}
                        className="w-full object-cover"
                        style={{ maxHeight: 300 }}
                        loading="lazy"
                      />
                    )}

                    {/* Save button overlay */}
                    <button
                      onClick={e => { e.stopPropagation(); toggleSave(post); }}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      {post.isSaved ? (
                        <BookmarkCheck size={16} className="text-primary" />
                      ) : (
                        <Bookmark size={16} className="text-white" />
                      )}
                    </button>
                  </div>
                )}

                {/* Thought-style card */}
                {post.postType === 'thought' && (
                  <div className="p-3 bg-gradient-to-br from-primary/10 to-accent/10 min-h-[100px] flex items-center">
                    <p className="text-sm font-medium text-foreground leading-relaxed">{post.caption}</p>
                  </div>
                )}

                {/* Info */}
                <div className="p-2.5 space-y-1.5">
                  {post.caption && post.postType !== 'thought' && (
                    <p className="text-xs text-foreground line-clamp-2 leading-snug">{post.caption}</p>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <img
                        src={post.author.avatarUrl}
                        alt={post.author.username}
                        className="w-5 h-5 rounded-full object-cover"
                        onError={e => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
                      />
                      <span className="text-[11px] text-muted-foreground font-medium truncate max-w-[80px]">
                        {post.author.displayName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={e => { e.stopPropagation(); toggleLike(post); }}
                        className="flex items-center gap-0.5"
                      >
                        <Heart
                          size={14}
                          className={cn(
                            "transition-colors",
                            post.isLiked ? "text-red-500 fill-red-500" : "text-muted-foreground"
                          )}
                        />
                        {post.likesCount > 0 && (
                          <span className="text-[10px] text-muted-foreground">{post.likesCount}</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Infinite scroll sentinel */}
        <div ref={sentinelRef} className="h-10" />
        {loadingMore && (
          <div className="text-center py-4 text-sm text-muted-foreground animate-pulse">Loading more...</div>
        )}
      </div>

      {/* Post detail dialog */}
      <Dialog open={!!selectedPost} onOpenChange={() => setSelectedPost(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-0">
          {selectedPost && (
            <div>
              {/* Media */}
              {selectedPost.mediaUrl && selectedPost.postType !== 'thought' && (
                selectedPost.postType === 'clip' ? (
                  <video
                    src={selectedPost.mediaUrl}
                    className="w-full max-h-[50vh] object-contain bg-black"
                    controls
                    autoPlay
                    playsInline
                  />
                ) : (
                  <img
                    src={selectedPost.mediaUrl}
                    alt={selectedPost.caption}
                    className="w-full max-h-[50vh] object-contain bg-black"
                  />
                )
              )}

              <div className="p-4 space-y-3">
                {/* Author */}
                <div className="flex items-center gap-2">
                  <img
                    src={selectedPost.author.avatarUrl}
                    alt={selectedPost.author.username}
                    className="w-9 h-9 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold">{selectedPost.author.displayName}</p>
                    <p className="text-xs text-muted-foreground">@{selectedPost.author.username}</p>
                  </div>
                </div>

                {/* Caption */}
                {selectedPost.caption && (
                  <p className="text-sm text-foreground">{selectedPost.caption}</p>
                )}

                {/* Actions */}
                <div className="flex items-center gap-4 pt-2 border-t border-border/30">
                  <button
                    onClick={() => toggleLike(selectedPost)}
                    className="flex items-center gap-1.5"
                  >
                    <Heart
                      size={20}
                      className={cn(
                        selectedPost.isLiked ? "text-red-500 fill-red-500" : "text-muted-foreground"
                      )}
                    />
                    <span className="text-sm">{selectedPost.likesCount}</span>
                  </button>

                  <button className="flex items-center gap-1.5 text-muted-foreground">
                    <MessageCircle size={20} />
                    <span className="text-sm">{selectedPost.commentsCount}</span>
                  </button>

                  <button
                    onClick={() => handleShare(selectedPost)}
                    className="flex items-center gap-1.5 text-muted-foreground"
                  >
                    <Share2 size={20} />
                  </button>

                  <button
                    onClick={() => toggleSave(selectedPost)}
                    className="ml-auto"
                  >
                    {selectedPost.isSaved ? (
                      <BookmarkCheck size={20} className="text-primary" />
                    ) : (
                      <Bookmark size={20} className="text-muted-foreground" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Post;
