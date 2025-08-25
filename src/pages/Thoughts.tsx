import { useState } from "react";
import { Heart, MessageCircle, Share, MoreHorizontal, Zap } from "lucide-react";
import Header from "@/components/layout/Header";
import Tags from "@/components/common/Tags";
import { cn } from "@/lib/utils";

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

const Thoughts = () => {
  const [newThought, setNewThought] = useState("");
  const [thoughts, setThoughts] = useState(mockThoughts);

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

  return (
    <div className="min-h-screen bg-background">
      <Header title="Thoughts" showNotifications={false} showMessages={false} showGlobal={false} />
      
      <div className="px-4 py-6 pb-20 max-w-md mx-auto">
        {/* Compose Thought */}
        <div className="glass border border-border/20 rounded-2xl p-4 mb-6">
          <div className="flex gap-3">
            <img
              src="https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face"
              alt="Your avatar"
              className="w-10 h-10 rounded-full"
            />
            <div className="flex-1">
              <textarea
                value={newThought}
                onChange={(e) => setNewThought(e.target.value)}
                placeholder="What's on your mind? Share your thoughts..."
                className="w-full bg-transparent border-none outline-none resize-none text-foreground placeholder:text-muted-foreground text-lg"
                rows={3}
                maxLength={280}
              />
              
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-4">
                  <span className={cn(
                    "text-xs font-medium",
                    newThought.length > 250 ? "text-red-500" : "text-muted-foreground"
                  )}>
                    {newThought.length}/280
                  </span>
                </div>
                
                <button
                  onClick={handlePost}
                  disabled={!newThought.trim()}
                  className={cn(
                    "px-6 py-2 rounded-full font-semibold transition-all duration-300",
                    newThought.trim()
                      ? "bg-gradient-primary text-primary-foreground hover:shadow-glow hover:scale-105"
                      : "bg-muted text-muted-foreground cursor-not-allowed"
                  )}
                >
                  Post
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Thoughts Feed */}
        <div className="space-y-4">
          {thoughts.map((thought, index) => (
            <div
              key={thought.id}
              className="glass border border-border/20 rounded-2xl p-4 hover-lift animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <img
                    src={thought.author.avatar}
                    alt={thought.author.username}
                    className="w-10 h-10 rounded-full"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">
                        @{thought.author.username}
                      </span>
                      {thought.author.verified && (
                        <div className="w-4 h-4 bg-gradient-primary rounded-full flex items-center justify-center">
                          <span className="text-xs text-primary-foreground font-bold">✓</span>
                        </div>
                      )}
                      <span className="text-xs text-muted-foreground">• {thought.timestamp}</span>
                    </div>
                  </div>
                </div>
                <button className="p-1 hover:bg-secondary/50 rounded-lg transition-colors">
                  <MoreHorizontal size={16} className="text-muted-foreground" />
                </button>
              </div>

              {/* Content */}
              <p className="text-foreground leading-relaxed mb-3">
                {thought.content}
              </p>

              {/* Tags */}
              <Tags 
                tags={thought.tags}
                mentions={thought.mentions}
                className="mb-3"
                onTagClick={(tag) => console.log('Tag clicked:', tag)}
                onMentionClick={(mention) => console.log('Mention clicked:', mention)}
              />

              {/* Actions */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <button
                    onClick={() => toggleLike(thought.id)}
                    className={cn(
                      "flex items-center gap-1 p-1 rounded-lg transition-all duration-300 hover:scale-110",
                      thought.engagement.isLiked 
                        ? "text-red-500" 
                        : "text-muted-foreground hover:text-red-500"
                    )}
                  >
                    <Heart 
                      size={16} 
                      className={cn(
                        "transition-all duration-300",
                        thought.engagement.isLiked && "fill-current"
                      )}
                    />
                    <span className="text-xs font-medium">{thought.engagement.likes}</span>
                  </button>
                  
                  <button className="flex items-center gap-1 p-1 rounded-lg text-muted-foreground hover:text-primary transition-all duration-300 hover:scale-110">
                    <MessageCircle size={16} />
                    <span className="text-xs font-medium">{thought.engagement.comments}</span>
                  </button>
                  
                  <button className="flex items-center gap-1 p-1 rounded-lg text-muted-foreground hover:text-primary transition-all duration-300 hover:scale-110">
                    <Share size={16} />
                    <span className="text-xs font-medium">{thought.engagement.shares}</span>
                  </button>
                </div>
                
                <button className="p-1 rounded-lg text-muted-foreground hover:text-gold transition-all duration-300 hover:scale-110">
                  <Zap size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Thoughts;