import { useState, useRef, useEffect } from "react";
import { Camera, Upload, X, Check, Hash, AtSign, MapPin, Clock, Heart, MessageCircle, Laugh, ThumbsUp, Star } from "lucide-react";
import Header from "@/components/layout/Header";
import Tags from "@/components/common/Tags";
import { cn } from "@/lib/utils";

interface Snap {
  id: string;
  image: string;
  caption: string;
  tags: string[];
  mentions: string[];
  location?: string;
  timestamp: string;
  expiresAt: string;
  isExpired: boolean;
  reactions: {
    total: number;
    userReaction?: string;
    breakdown: { [key: string]: number };
  };
  author: {
    username: string;
    avatar: string;
    snapScore: number;
  };
}

const mockSnaps: Snap[] = [
  {
    id: "snap_1",
    image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=400&fit=crop",
    caption: "Perfect morning chai ☕",
    tags: ["#MorningVibes", "#Chai", "#Delhi"],
    mentions: ["@chai_lover"],
    location: "Delhi, India",
    timestamp: "2m",
    expiresAt: "22h",
    isExpired: false,
    reactions: {
      total: 15,
      userReaction: "❤️",
      breakdown: { "❤️": 8, "😂": 4, "👍": 2, "⭐": 1 }
    },
    author: {
      username: "priya_delhi",
      avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face",
      snapScore: 2750
    }
  },
  {
    id: "snap_2",
    image: "https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=400&h=400&fit=crop",
    caption: "Street art discovery! 🎨",
    tags: ["#StreetArt", "#Mumbai", "#Art"],
    mentions: [],
    location: "Mumbai, India",
    timestamp: "15m",
    expiresAt: "21h",
    isExpired: false,
    reactions: {
      total: 23,
      breakdown: { "❤️": 12, "😂": 6, "👍": 3, "⭐": 2 }
    },
    author: {
      username: "artist_kay",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
      snapScore: 1890
    }
  }
];

// Mock user data
const mockUser = {
  snapScore: 2750,
  totalSnaps: 45,
  streakDays: 7
};

const Snap = () => {
  const [activeTab, setActiveTab] = useState<"create" | "feed">("feed");
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [mentions, setMentions] = useState<string[]>([]);
  const [currentTag, setCurrentTag] = useState("");
  const [currentMention, setCurrentMention] = useState("");
  const [showCamera, setShowCamera] = useState(false);
  const [snapScore, setSnapScore] = useState(mockUser.snapScore);
  const [snaps, setSnaps] = useState(mockSnaps);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      setStream(mediaStream);
      setShowCamera(true);
      if (cameraRef.current) {
        cameraRef.current.srcObject = mediaStream;
      }
    } catch (error) {
      console.error('Camera access denied:', error);
      // Fallback to file upload
      fileInputRef.current?.click();
    }
  };

  const capturePhoto = () => {
    if (cameraRef.current) {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (context) {
        canvas.width = cameraRef.current.videoWidth;
        canvas.height = cameraRef.current.videoHeight;
        context.drawImage(cameraRef.current, 0, 0);
        const imageData = canvas.toDataURL('image/jpeg');
        setSelectedImage(imageData);
        stopCamera();
      }
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowCamera(false);
  };

  const addTag = () => {
    if (currentTag.trim() && !tags.includes(currentTag.trim())) {
      setTags([...tags, currentTag.trim()]);
      setCurrentTag("");
    }
  };

  const addMention = () => {
    if (currentMention.trim() && !mentions.includes(currentMention.trim())) {
      setMentions([...mentions, currentMention.trim()]);
      setCurrentMention("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const removeMention = (mentionToRemove: string) => {
    setMentions(mentions.filter(mention => mention !== mentionToRemove));
  };

  const shareSnap = () => {
    if (!selectedImage || !caption.trim()) return;
    
    const newSnap: Snap = {
      id: `snap_${Date.now()}`,
      image: selectedImage,
      caption,
      tags,
      mentions,
      location: "Your Location",
      timestamp: "now",
      expiresAt: "24h",
      isExpired: false,
      reactions: { total: 0, breakdown: {} },
      author: {
        username: "priya_delhi",
        avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face",
        snapScore: snapScore + 10
      }
    };
    
    setSnaps([newSnap, ...snaps]);
    setSnapScore(prev => prev + 10);
    
    // Reset form
    setSelectedImage("");
    setCaption("");
    setTags([]);
    setMentions([]);
    setActiveTab("feed");
  };

  const addReaction = (snapId: string, emoji: string) => {
    setSnaps(snaps.map(snap => {
      if (snap.id === snapId) {
        const newBreakdown = { ...snap.reactions.breakdown };
        const hadReaction = snap.reactions.userReaction;
        
        // Remove previous reaction
        if (hadReaction && newBreakdown[hadReaction]) {
          newBreakdown[hadReaction]--;
          if (newBreakdown[hadReaction] === 0) {
            delete newBreakdown[hadReaction];
          }
        }
        
        // Add new reaction
        if (!hadReaction || hadReaction !== emoji) {
          newBreakdown[emoji] = (newBreakdown[emoji] || 0) + 1;
          setSnapScore(prev => prev + 1);
          
          return {
            ...snap,
            reactions: {
              total: Object.values(newBreakdown).reduce((a, b) => a + b, 0),
              userReaction: emoji,
              breakdown: newBreakdown
            }
          };
        } else {
          // Remove reaction if clicking same emoji
          return {
            ...snap,
            reactions: {
              total: Object.values(newBreakdown).reduce((a, b) => a + b, 0),
              userReaction: undefined,
              breakdown: newBreakdown
            }
          };
        }
      }
      return snap;
    }));
  };

  if (showCamera) {
    return (
      <div className="fixed inset-0 bg-black z-50">
        <div className="relative h-full">
          <video
            ref={cameraRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
          
          {/* Camera Controls */}
          <div className="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-8">
            <button
              onClick={stopCamera}
              className="w-12 h-12 bg-black/50 rounded-full flex items-center justify-center backdrop-blur-sm"
            >
              <X size={24} className="text-white" />
            </button>
            
            <button
              onClick={capturePhoto}
              className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg"
            >
              <div className="w-12 h-12 bg-white rounded-full border-4 border-gray-300" />
            </button>
            
            <div className="w-12 h-12" /> {/* Spacer */}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title="Snap" showNotifications={false} showMessages={false} showGlobal={false} />
      
      {/* Snap Score Header */}
      <div className="glass border-b border-border/20 animate-slide-up">
        <div className="px-4 py-3 max-w-md mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-primary rounded-full flex items-center justify-center">
                <Star size={20} className="text-primary-foreground" />
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground">Snap Score</div>
                <div className="text-lg font-bold text-primary">{snapScore.toLocaleString()}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted-foreground">Streak</div>
              <div className="text-sm font-semibold text-foreground">{mockUser.streakDays} days 🔥</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-border bg-card">
        <button
          onClick={() => setActiveTab("feed")}
          className={cn(
            "flex-1 py-3 text-sm font-medium border-b-2 transition-colors",
            activeTab === "feed" 
              ? "border-primary text-primary" 
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Snap Feed
        </button>
        <button
          onClick={() => setActiveTab("create")}
          className={cn(
            "flex-1 py-3 text-sm font-medium border-b-2 transition-colors",
            activeTab === "create" 
              ? "border-primary text-primary" 
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Create Snap
        </button>
      </div>
      
      <div className="px-4 py-6 pb-20 max-w-md mx-auto">
        {activeTab === "feed" ? (
          /* Snap Feed */
          <div className="space-y-4">
            {snaps.filter(snap => !snap.isExpired).map((snap) => (
              <div
                key={snap.id}
                className="glass border border-border/20 rounded-2xl overflow-hidden hover-lift"
              >
                {/* Snap Header */}
                <div className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={snap.author.avatar}
                      alt={snap.author.username}
                      className="w-8 h-8 rounded-full"
                    />
                    <div>
                      <div className="text-sm font-semibold text-foreground">@{snap.author.username}</div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{snap.timestamp}</span>
                        <span>•</span>
                        <span>Expires in {snap.expiresAt}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Star size={10} className="text-gold" />
                          {snap.author.snapScore}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Snap Image */}
                <div className="relative aspect-square">
                  <img
                    src={snap.image}
                    alt="Snap"
                    className="w-full h-full object-cover"
                  />
                  
                  {/* Expiry Timer Overlay */}
                  <div className="absolute top-2 right-2 glass text-white text-xs px-2 py-1 rounded-full">
                    ⏰ {snap.expiresAt}
                  </div>
                </div>

                {/* Snap Content */}
                <div className="p-3">
                  <p className="text-sm text-foreground mb-2">{snap.caption}</p>
                  
                  {(snap.tags.length > 0 || snap.mentions.length > 0) && (
                    <Tags 
                      tags={snap.tags}
                      mentions={snap.mentions}
                      className="mb-3"
                    />
                  )}

                  {/* Reaction Bar */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {["❤️", "😂", "👍", "⭐"].map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => addReaction(snap.id, emoji)}
                          className={cn(
                            "text-lg p-1 rounded-lg transition-all duration-300 hover:scale-125",
                            snap.reactions.userReaction === emoji && "bg-primary/20 scale-110"
                          )}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                    
                    <div className="text-xs text-muted-foreground">
                      {snap.reactions.total > 0 && `${snap.reactions.total} reactions`}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : activeTab === "create" && !selectedImage ? (
          <>
            {/* Capture Options */}
            <div className="mb-8">
              <h2 className="text-xl font-bold text-foreground mb-6 text-center">
                Capture the moment
              </h2>
              
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={startCamera}
                  className="glass p-6 rounded-2xl border border-border/20 hover:border-primary/30 transition-all group"
                >
                  <Camera size={32} className="mx-auto mb-3 text-primary group-hover:scale-110 transition-transform" />
                  <div className="text-sm font-medium text-foreground">Take Photo</div>
                  <div className="text-xs text-muted-foreground mt-1">Use camera</div>
                </button>
                
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="glass p-6 rounded-2xl border border-border/20 hover:border-primary/30 transition-all group"
                >
                  <Upload size={32} className="mx-auto mb-3 text-primary group-hover:scale-110 transition-transform" />
                  <div className="text-sm font-medium text-foreground">Upload</div>
                  <div className="text-xs text-muted-foreground mt-1">From gallery</div>
                </button>
              </div>
              
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                className="hidden"
              />
            </div>

            {/* Recent Snaps */}
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-4">Recent Snaps</h3>
              <div className="grid grid-cols-2 gap-3">
                {mockSnaps.map((snap) => (
                  <div
                    key={snap.id}
                    className="relative aspect-square rounded-xl overflow-hidden glass border border-border/20"
                  >
                    <img
                      src={snap.image}
                      alt="Snap"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-2 right-2">
                      <div className="flex items-center gap-2 mb-1">
                        <img
                          src={snap.author.avatar}
                          alt={snap.author.username}
                          className="w-5 h-5 rounded-full"
                        />
                        <span className="text-white text-xs font-medium">
                          @{snap.author.username}
                        </span>
                        <div className="flex items-center gap-1 text-white/70">
                          <Clock size={10} />
                          <span className="text-xs">{snap.timestamp}</span>
                        </div>
                      </div>
                      <p className="text-white text-xs line-clamp-2">{snap.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : activeTab === "create" && selectedImage ? (
          <>
            {/* Preview & Edit */}
            <div className="mb-6">
              <div className="relative aspect-square rounded-2xl overflow-hidden mb-4">
                <img
                  src={selectedImage}
                  alt="Selected snap"
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setSelectedImage("")}
                  className="absolute top-3 right-3 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center backdrop-blur-sm"
                >
                  <X size={16} className="text-white" />
                </button>
              </div>
            </div>

            {/* Caption */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-foreground mb-2">
                Caption
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="What's happening?"
                className="w-full p-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all resize-none"
                rows={3}
              />
            </div>

            {/* Tags */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-foreground mb-2">
                Tags
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={currentTag}
                  onChange={(e) => setCurrentTag(e.target.value)}
                  placeholder="Add tag"
                  className="flex-1 p-2 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                  onKeyPress={(e) => e.key === 'Enter' && addTag()}
                />
                <button
                  onClick={addTag}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
                >
                  <Hash size={16} />
                </button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
                    >
                      #{tag}
                      <button
                        onClick={() => removeTag(tag)}
                        className="hover:text-primary/70"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Mentions */}
            <div className="mb-8">
              <label className="block text-sm font-medium text-foreground mb-2">
                Mentions
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={currentMention}
                  onChange={(e) => setCurrentMention(e.target.value)}
                  placeholder="@username"
                  className="flex-1 p-2 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                  onKeyPress={(e) => e.key === 'Enter' && addMention()}
                />
                <button
                  onClick={addMention}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
                >
                  <AtSign size={16} />
                </button>
              </div>
              {mentions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {mentions.map((mention) => (
                    <span
                      key={mention}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-secondary/10 text-secondary rounded-full text-sm"
                    >
                      @{mention}
                      <button
                        onClick={() => removeMention(mention)}
                        className="hover:text-secondary/70"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Share Button */}
            <button
              onClick={shareSnap}
              disabled={!caption.trim()}
              className={cn(
                "w-full py-3 rounded-xl font-semibold transition-all duration-300",
                caption.trim() 
                  ? "bg-gradient-primary text-primary-foreground hover:shadow-glow hover:scale-[1.02]"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
            >
              Share Snap
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
};

export default Snap;