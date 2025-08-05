import { Heart, MessageCircle, Share, MoreHorizontal, Play } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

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
  const [isLiked, setIsLiked] = useState(post.engagement.isLiked);
  const [likesCount, setLikesCount] = useState(post.engagement.likes);

  const handleLike = () => {
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
  };

  return (
    <article className="bg-card rounded-xl shadow-sm border border-border overflow-hidden mb-4">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <img
            src={post.author.avatar}
            alt={post.author.username}
            className="w-10 h-10 rounded-full border-2 border-gradient-primary"
          />
          <div>
            <div className="flex items-center gap-1">
              <h3 className="font-semibold text-sm text-foreground">
                {post.author.username}
              </h3>
              {post.author.verified && (
                <div className="w-4 h-4 bg-gradient-primary rounded-full flex items-center justify-center">
                  <span className="text-xs text-primary-foreground">✓</span>
                </div>
              )}
            </div>
            {post.content.location && (
              <p className="text-xs text-muted-foreground">{post.content.location}</p>
            )}
          </div>
        </div>
        <button className="p-2 hover:bg-muted rounded-full transition-colors">
          <MoreHorizontal size={16} className="text-muted-foreground" />
        </button>
      </div>

      {/* Media */}
      <div className="relative aspect-square bg-muted">
        {post.content.type === 'video' && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <button className="w-16 h-16 bg-black/50 rounded-full flex items-center justify-center backdrop-blur-sm">
              <Play size={24} className="text-white ml-1" fill="white" />
            </button>
          </div>
        )}
        <img
          src={post.content.media[0]}
          alt="Post content"
          className="w-full h-full object-cover"
        />
        {post.content.media.length > 1 && (
          <div className="absolute top-3 right-3 bg-black/50 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
            1/{post.content.media.length}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <button
              onClick={handleLike}
              className={cn(
                "transition-all duration-200 hover:scale-110",
                isLiked && "text-red-500"
              )}
            >
              <Heart 
                size={20} 
                className={cn(isLiked && "fill-current")}
              />
            </button>
            <button className="hover:text-primary transition-colors hover:scale-110 transition-transform duration-200">
              <MessageCircle size={20} />
            </button>
            <button className="hover:text-primary transition-colors hover:scale-110 transition-transform duration-200">
              <Share size={20} />
            </button>
          </div>
          <div className="text-xs text-muted-foreground">
            {post.timestamp}
          </div>
        </div>

        {/* Engagement Stats */}
        <div className="text-sm font-semibold text-foreground mb-2">
          {likesCount.toLocaleString()} likes
        </div>

        {/* Caption */}
        <div className="text-sm">
          <span className="font-semibold text-foreground mr-2">{post.author.username}</span>
          <span className="text-foreground">{post.content.caption}</span>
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