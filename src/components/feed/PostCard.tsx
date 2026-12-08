import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, MessageCircle, Share, MoreHorizontal, Play, Bookmark, Rocket, BarChart3 } from "lucide-react";
import Tags from "@/components/common/Tags";
import { cn } from "@/lib/utils";
import { useAppState } from "@/hooks/useAppState";
import { toast } from "sonner";
import FactCheckBadge from "@/components/moderation/FactCheckBadge";
import ReportDialog from "@/components/moderation/ReportDialog";
import postChai from "@/assets/ai-posts/post-chai.jpg";
import postDelhi from "@/assets/ai-posts/post-delhi.jpg";
import postCafe from "@/assets/ai-posts/post-cafe.jpg";
import postConcert from "@/assets/ai-posts/post-concert.jpg";

const AI_FALLBACK_IMAGES = [postChai, postDelhi, postCafe, postConcert];

function getFallbackPostImage(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return AI_FALLBACK_IMAGES[hash % AI_FALLBACK_IMAGES.length];
}
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import CommentsSheet from "@/components/post/CommentsSheet";
import PostAnalyticsModal from "@/components/post/PostAnalyticsModal";
import BoostPostModal from "@/components/post/BoostPostModal";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProfileId } from "@/hooks/useCurrentProfileId";
import { postsApi } from "@/services/postsApi";

// Helper functions to extract tags and mentions from caption
const extractTags = (caption: string): string[] => {
  const tagRegex = /#\w+/g;
  return caption.match(tagRegex) || [];
};

const extractMentions = (caption: string): string[] => {
  const mentionRegex = /@\w+/g;
  return caption.match(mentionRegex) || [];
};

interface PostCardProps {
  post: {
    id: string;
    author: {
      username: string;
      avatar: string;
      verified?: boolean;
    };
    content: {
      type: 'image' | 'video' | 'carousel';
      media: string[];
      caption: string;
      location?: string;
    };
    engagement: {
      likes: number;
      comments: number;
      shares: number;
      isLiked: boolean;
    };
    timestamp: string;
    isSaved?: boolean;
    isOwn?: boolean;
  };
}

const PostCard = ({ post }: PostCardProps) => {
  const navigate = useNavigate();
  const { updatePostLike, updatePostComment, updatePostShare, toggleSavePost, savedPosts } = useAppState();
  const { profileId } = useCurrentProfileId();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [boostOpen, setBoostOpen] = useState(false);
  const [commentCount, setCommentCount] = useState(post.engagement.comments);
  const isUuid = /^[0-9a-f-]{36}$/i.test(post.id);

  // Track view (best-effort, only for real DB posts)
  useEffect(() => {
    if (!isUuid) return;
    (async () => {
      const sb = supabase as any;
      const { data } = await sb.from("posts").select("views_count").eq("id", post.id).maybeSingle();
      if (data) await sb.from("posts").update({ views_count: (data.views_count || 0) + 1 }).eq("id", post.id);
    })().catch(() => {});
  }, [post.id]);

  const [liked, setLiked] = useState(post.engagement.isLiked);
  const [likes, setLikes] = useState(post.engagement.likes);
  const [saved, setSaved] = useState(!!post.isSaved || savedPosts.some(p => p.id === post.id));
  const isPostSaved = saved;
  const isOwner = !!profileId && isUuid && !!post.isOwn;

  const handleLike = async () => {
    if (!isUuid) { updatePostLike(post.id); setLiked(!liked); setLikes(likes + (liked ? -1 : 1)); return; }
    if (!profileId) return;
    const was = liked;
    setLiked(!was); setLikes((n) => n + (was ? -1 : 1));
    try { await postsApi.toggleLike(post.id, profileId, was); }
    catch { setLiked(was); setLikes((n) => n + (was ? 1 : -1)); toast.error("Couldn't update like"); }
  };

  const handleShare = async () => {
    updatePostShare(post.id);
    const url = `${window.location.origin}/post/${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${post.author.username} on Filos`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard");
      }
    } catch {
      /* user cancelled */
    }
  };

  const handleSave = async () => {
    const was = saved;
    setSaved(!was);
    if (!isUuid) { toggleSavePost(post.id); return; }
    if (!profileId) return;
    try { await postsApi.toggleSave(post.id, profileId, was); toast(was ? "Removed from saved" : "Saved to your collection"); }
    catch { setSaved(was); toast.error("Couldn't update save"); }
  };

  return (
    <article className="bg-card rounded-2xl shadow-soft border border-border/50 overflow-hidden mb-6 hover-lift animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <button
          type="button"
          onClick={() => navigate(`/profile/${encodeURIComponent(post.author.username)}`)}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="relative group">
            <img
              src={post.author.avatar}
              alt={post.author.username}
              className="w-11 h-11 rounded-full border-2 border-primary/20 object-cover transition-all duration-300 group-hover:border-primary/50"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/placeholder.svg';
              }}
            />
            <div className="absolute inset-0 rounded-full bg-gradient-primary opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm text-foreground hover:text-primary transition-colors cursor-pointer">
                {post.author.username}
              </h3>
              {post.author.verified && (
                <div className="w-4 h-4 bg-gradient-primary rounded-full flex items-center justify-center shadow-glow">
                  <span className="text-xs text-primary-foreground font-bold">✓</span>
                </div>
              )}
            </div>
            {post.content.location && (
              <p className="text-xs text-muted-foreground hover:text-foreground transition-colors">{post.content.location}</p>
            )}
          </div>
        </button>
        <Popover>
          <PopoverTrigger asChild>
            <button className="p-2 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group">
              <MoreHorizontal size={16} className="text-muted-foreground group-hover:text-foreground transition-colors" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-48 p-2 space-y-1">
            {isOwner && (
              <>
                <button
                  onClick={() => setAnalyticsOpen(true)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted text-left"
                >
                  <BarChart3 size={14} /> View insights
                </button>
                <button
                  onClick={() => setBoostOpen(true)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted text-left text-primary"
                >
                  <Rocket size={14} /> Boost post
                </button>
              </>
            )}
            <ReportDialog contentType="post" contentId={post.id} />
          </PopoverContent>
        </Popover>
      </div>

      {/* Media */}
      <div className="relative aspect-square bg-gradient-subtle overflow-hidden group">
        {post.content.type === 'video' && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <button className="w-16 h-16 glass rounded-full flex items-center justify-center hover:scale-110 transition-transform duration-300 group">
              <Play size={24} className="text-white ml-1 group-hover:scale-110 transition-transform" fill="white" />
            </button>
          </div>
        )}
        <img
          src={post.content.media[0] || getFallbackPostImage(post.id)}
          alt="Post content"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            const img = e.target as HTMLImageElement;
            const fallback = getFallbackPostImage(post.id);
            if (img.src !== fallback) img.src = fallback;
          }}
        />
        {post.content.media.length > 1 && (
          <div className="absolute top-3 right-3 glass text-white text-xs px-3 py-1.5 rounded-full font-medium">
            1/{post.content.media.length}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-5">
            <button
              onClick={handleLike}
              className={cn(
                "p-1 rounded-lg transition-all duration-300 hover:scale-125 hover:bg-red-50",
                liked && "text-red-500"
              )}
            >
              <Heart 
                size={22} 
                className={cn(
                  "transition-all duration-300",
                  liked && "fill-current scale-110"
                )}
              />
            </button>
            <button 
              onClick={() => setCommentsOpen(true)}
              className="p-1 rounded-lg hover:text-primary hover:bg-primary/10 transition-all duration-300 hover:scale-125"
            >
              <MessageCircle size={22} />
            </button>
            <button 
              onClick={handleShare}
              className="p-1 rounded-lg hover:text-primary hover:bg-primary/10 transition-all duration-300 hover:scale-125"
            >
              <Share size={22} />
            </button>
          </div>
          <button 
            onClick={handleSave}
            className={cn(
              "p-1 rounded-lg transition-all duration-300 hover:scale-125",
              isPostSaved ? "text-primary" : "hover:text-primary hover:bg-primary/10"
            )}
          >
            <Bookmark 
              size={22} 
              className={cn(
                "transition-all duration-300",
                isPostSaved && "fill-current"
              )}
            />
          </button>
          <div className="text-xs text-muted-foreground font-medium">
            {post.timestamp}
          </div>
        </div>

        {/* Engagement Stats */}
        <div className="text-sm font-semibold text-foreground mb-2">
          {likes.toLocaleString()} likes
        </div>

        {/* Caption */}
        <div className="text-sm mb-3">
          <span className="font-semibold text-foreground mr-2">{post.author.username}</span>
          <span className="text-foreground">{post.content.caption}</span>
        </div>
        
        {/* Tags */}
        <Tags 
          tags={extractTags(post.content.caption)}
          mentions={extractMentions(post.content.caption)}
          className="mb-2"
          onTagClick={(tag) => console.log('Tag clicked:', tag)}
          onMentionClick={(mention) => console.log('Mention clicked:', mention)}
        />

        {/* AI Fact-check */}
        <div className="mt-2">
          <FactCheckBadge
            postId={post.id}
            text={post.content.caption}
            mediaUrl={post.content.media?.[0]}
          />
        </div>

        {/* Comments Preview */}
        {commentCount > 0 && (
          <button
            onClick={() => setCommentsOpen(true)}
            className="text-sm text-muted-foreground mt-2 hover:text-foreground transition-colors"
          >
            View all {commentCount} comments
          </button>
        )}
      </div>

      <CommentsSheet
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
        postId={post.id}
        onCountChange={(n) => {
          setCommentCount(n);
          if (n > post.engagement.comments) updatePostComment(post.id);
        }}
      />
      {isOwner && (
        <>
          <PostAnalyticsModal open={analyticsOpen} onOpenChange={setAnalyticsOpen} postId={post.id} />
          <BoostPostModal open={boostOpen} onOpenChange={setBoostOpen} postId={post.id} />
        </>
      )}
    </article>
  );
};

export default PostCard;