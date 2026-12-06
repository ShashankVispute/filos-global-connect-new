import { useState, useMemo } from "react";
import { Heart, MessageCircle, Share, MoreHorizontal, Zap, Send } from "lucide-react";
import Header from "@/components/layout/Header";
import Tags from "@/components/common/Tags";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";

interface Thought {
  id: string;
  author: {
    username: string;
    avatar: string;
    verified?: boolean;
  };
  content: string;
  tags: string[];
  mentions: string[];
  engagement: {
    likes: number;
    comments: number;
    shares: number;
    isLiked: boolean;
  };
  timestamp: string;
}

const mockThoughts: Thought[] = [
  {
    id: "thought_1",
    author: {
      username: "priya_delhi",
      avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: "Just had the most amazing masala chai from a street vendor in Old Delhi. Sometimes the best experiences come from the most unexpected places! ☕✨",
    tags: ["#Delhi", "#StreetFood", "#Chai"],
    mentions: [],
    engagement: {
      likes: 42,
      comments: 8,
      shares: 3,
      isLiked: false
    },
    timestamp: "2m"
  },
  {
    id: "thought_2",
    author: {
      username: "artist_raj",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
      verified: false
    },
    content: "Working on a new painting inspired by Rajasthani folk art. The colors and patterns tell stories that have been passed down for generations 🎨",
    tags: ["#Art", "#Rajasthan", "#FolkArt", "#Painting"],
    mentions: ["@art_lovers"],
    engagement: {
      likes: 127,
      comments: 15,
      shares: 22,
      isLiked: true
    },
    timestamp: "15m"
  },
  {
    id: "thought_3",
    author: {
      username: "tech_guru",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
      verified: true
    },
    content: "India's tech ecosystem is booming! From AI startups in Bangalore to fintech innovations in Mumbai, we're creating solutions for the world 🚀",
    tags: ["#TechIndia", "#Startup", "#Innovation", "#AI"],
    mentions: [],
    engagement: {
      likes: 89,
      comments: 12,
      shares: 18,
      isLiked: false
    },
    timestamp: "1h"
  }
];

const Thoughts = ({ embedded = false }: { embedded?: boolean }) => {
  const { toast } = useToast();
  const { isKidsModeActive } = useKidsMode();
  const [newThought, setNewThought] = useState("");
  const [thoughts, setThoughts] = useState(mockThoughts);

  // Filter thoughts for kids mode
  const displayThoughts = useMemo(() => {
    if (!isKidsModeActive) return thoughts;
    return thoughts.filter(thought => isContentSafeForKids(thought.content));
  }, [thoughts, isKidsModeActive]);

  const handlePost = () => {
    if (!newThought.trim()) return;
    
    const thought: Thought = {
      id: `thought_${Date.now()}`,
      author: {
        username: "priya_delhi",
        avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face",
        verified: true
      },
      content: newThought,
      tags: extractTags(newThought),
      mentions: extractMentions(newThought),
      engagement: {
        likes: 0,
        comments: 0,
        shares: 0,
        isLiked: false
      },
      timestamp: "now"
    };
    
    setThoughts([thought, ...thoughts]);
    setNewThought("");
  };

  const extractTags = (content: string): string[] => {
    const tagRegex = /#\w+/g;
    return content.match(tagRegex) || [];
  };

  const extractMentions = (content: string): string[] => {
    const mentionRegex = /@\w+/g;
    return content.match(mentionRegex) || [];
  };

  const toggleLike = (thoughtId: string) => {
    setThoughts(thoughts.map(thought => 
      thought.id === thoughtId 
        ? {
            ...thought,
            engagement: {
              ...thought.engagement,
              isLiked: !thought.engagement.isLiked,
              likes: thought.engagement.isLiked 
                ? thought.engagement.likes - 1 
                : thought.engagement.likes + 1
            }
          }
        : thought
    ));
  };

  const handleComment = (thoughtId: string) => {
    setThoughts(thoughts.map(thought => 
      thought.id === thoughtId 
        ? {
            ...thought,
            engagement: {
              ...thought.engagement,
              comments: thought.engagement.comments + 1
            }
          }
        : thought
    ));
    toast({
      title: "Comment Added",
      description: "Your comment has been posted",
    });
  };

  const handleShare = (thoughtId: string) => {
    setThoughts(thoughts.map(thought => 
      thought.id === thoughtId 
        ? {
            ...thought,
            engagement: {
              ...thought.engagement,
              shares: thought.engagement.shares + 1
            }
          }
        : thought
    ));
    toast({
      title: "Thought Shared",
      description: "Thought has been shared successfully",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      {!embedded && <Header title="Thoughts" showNotifications={false} showThoughts={false} showGlobal={false} />}
      
      <div className="px-4 py-6 pb-20 max-w-2xl mx-auto">
        {/* Compose Thought */}
        <div className="glass border border-border/20 rounded-3xl p-5 mb-6 shadow-soft hover-lift animate-fade-in">
          <div className="flex gap-4">
            <img
              src="https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face"
              alt="Your avatar"
              className="w-12 h-12 rounded-full ring-2 ring-primary/20"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/placeholder.svg';
              }}
            />
            <div className="flex-1">
              <textarea
                value={newThought}
                onChange={(e) => setNewThought(e.target.value)}
                placeholder="What's on your mind? Share your thoughts..."
                className="w-full bg-transparent border-none outline-none resize-none text-foreground placeholder:text-muted-foreground text-base leading-relaxed"
                rows={3}
                maxLength={280}
              />
              
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/20">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-xs font-semibold px-3 py-1 rounded-full transition-colors",
                    newThought.length > 250 
                      ? "bg-destructive/10 text-destructive" 
                      : "bg-muted text-muted-foreground"
                  )}>
                    {newThought.length}/280
                  </span>
                </div>
                
                <Button
                  onClick={handlePost}
                  disabled={!newThought.trim()}
                  className={cn(
                    "rounded-full font-semibold gap-2 transition-all duration-300",
                    newThought.trim()
                      ? "bg-gradient-primary hover:shadow-glow hover:scale-105"
                      : ""
                  )}
                >
                  <Send size={16} />
                  Post Thought
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Thoughts Feed */}
        <div className="space-y-5">
          {displayThoughts.map((thought, index) => (
            <div
              key={thought.id}
              className="glass border border-border/20 rounded-3xl p-5 shadow-soft hover:shadow-medium transition-all duration-300 animate-fade-in group"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={thought.author.avatar}
                    alt={thought.author.username}
                    className="w-11 h-11 rounded-full ring-2 ring-primary/10 group-hover:ring-primary/30 transition-all"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/placeholder.svg';
                    }}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground">
                        @{thought.author.username}
                      </span>
                      {thought.author.verified && (
                        <div className="w-4 h-4 bg-gradient-primary rounded-full flex items-center justify-center shadow-glow">
                          <span className="text-[10px] text-primary-foreground font-bold">✓</span>
                        </div>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">{thought.timestamp}</span>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <MoreHorizontal size={18} className="text-muted-foreground" />
                </Button>
              </div>

              {/* Content */}
              <p className="text-foreground leading-relaxed mb-4 text-base">
                {thought.content}
              </p>

              {/* Tags */}
              <Tags 
                tags={thought.tags}
                mentions={thought.mentions}
                className="mb-4"
                onTagClick={(tag) => console.log('Tag clicked:', tag)}
                onMentionClick={(mention) => console.log('Mention clicked:', mention)}
              />

              {/* Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-border/20">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleLike(thought.id)}
                    className={cn(
                      "rounded-full gap-1.5 transition-all duration-300 hover:scale-105",
                      thought.engagement.isLiked 
                        ? "text-red-500 hover:text-red-600 bg-red-500/10 hover:bg-red-500/20" 
                        : "text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                    )}
                  >
                    <Heart 
                      size={18} 
                      className={cn(
                        "transition-all duration-300",
                        thought.engagement.isLiked && "fill-current animate-pulse"
                      )}
                    />
                    <span className="text-xs font-semibold">{thought.engagement.likes}</span>
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleComment(thought.id)}
                    className="rounded-full gap-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 hover:scale-105"
                  >
                    <MessageCircle size={18} />
                    <span className="text-xs font-semibold">{thought.engagement.comments}</span>
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleShare(thought.id)}
                    className="rounded-full gap-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 hover:scale-105"
                  >
                    <Share size={18} />
                    <span className="text-xs font-semibold">{thought.engagement.shares}</span>
                  </Button>
                </div>
                
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full text-muted-foreground hover:text-yellow-500 hover:bg-yellow-500/10 transition-all duration-300 hover:scale-110"
                >
                  <Zap size={18} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Thoughts;