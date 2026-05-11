import { useState } from "react";
import { Heart, MessageCircle, Share, MoreHorizontal, Play, Bookmark } from "lucide-react";
import Tags from "@/components/common/Tags";
import { cn } from "@/lib/utils";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/use-toast";
import FactCheckBadge from "@/components/moderation/FactCheckBadge";
import ReportDialog from "@/components/moderation/ReportDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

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
  };
}

const PostCard = ({ post }: PostCardProps) => {
  const { updatePostLike, updatePostComment, updatePostShare, toggleSavePost, savedPosts } = useAppState();
  const { toast } = useToast();
  
  const isPostSaved = savedPosts.some(p => p.id === post.id);

  const handleLike = () => {
    updatePostLike(post.id);
    if (!post.engagement.isLiked) {
      toast({
        title: "❤️ Liked!",
        description: `You liked ${post.author.username}'s post`,
      });
    }
  };

  const handleComment = () => {
    updatePostComment(post.id);
    toast({
      title: "💬 Comment Added",
      description: "Your comment has been posted",
    });
  };

  const handleShare = () => {
    updatePostShare(post.id);
    toast({
      title: "📤 Post Shared",
      description: "Post has been shared successfully",
    });
  };

  const handleSave = () => {
    toggleSavePost(post.id);
    toast({
      title: isPostSaved ? "🔖 Removed from Saved" : "🔖 Post Saved",
      description: isPostSaved ? "Post removed from your saved collection" : "Post saved to your collection",
    });
  };

  return (
    <article className="bg-card rounded-2xl shadow-soft border border-border/50 overflow-hidden mb-6 hover-lift animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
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
                <div className="w-4 h-4 bg-gradient-primary rounded-full flex items-center justify-center shadow-glow animate-pulse-glow">
                  <span className="text-xs text-primary-foreground font-bold">✓</span>
                </div>
              )}
            </div>
            {post.content.location && (
              <p className="text-xs text-muted-foreground hover:text-foreground transition-colors">{post.content.location}</p>
            )}
          </div>
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <button className="p-2 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group">
              <MoreHorizontal size={16} className="text-muted-foreground group-hover:text-foreground transition-colors" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-44 p-2">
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
          src={post.content.media[0]}
          alt="Post content"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/placeholder.svg';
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
                post.engagement.isLiked && "text-red-500 animate-pulse-glow"
              )}
            >
              <Heart 
                size={22} 
                className={cn(
                  "transition-all duration-300",
                  post.engagement.isLiked && "fill-current scale-110"
                )}
              />
            </button>
            <button 
              onClick={handleComment}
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
          {post.engagement.likes.toLocaleString()} likes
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
        {post.engagement.comments > 0 && (
          <button className="text-sm text-muted-foreground mt-2 hover:text-foreground transition-colors">
            View all {post.engagement.comments} comments
          </button>
        )}
      </div>
    </article>
  );
};

export default PostCard;