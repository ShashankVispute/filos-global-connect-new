import { useState, useRef } from "react";
import { Camera, Upload, X, Check, Hash, AtSign, MapPin, Clock } from "lucide-react";
import Header from "@/components/layout/Header";
import { cn } from "@/lib/utils";

interface Snap {
  id: string;
  image: string;
  caption: string;
  tags: string[];
  mentions: string[];
  location?: string;
  timestamp: string;
  author: {
    username: string;
    avatar: string;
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
    author: {
      username: "priya_delhi",
      avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face"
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
    author: {
      username: "artist_kay",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face"
    }
  }
];

const Snap = () => {
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [mentions, setMentions] = useState<string[]>([]);
  const [currentTag, setCurrentTag] = useState("");
  const [currentMention, setCurrentMention] = useState("");
  const [showCamera, setShowCamera] = useState(false);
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
    
    // Here you would typically upload the snap to your backend
    console.log('Sharing snap:', {
      image: selectedImage,
      caption,
      tags,
      mentions
    });
    
    // Reset form
    setSelectedImage("");
    setCaption("");
    setTags([]);
    setMentions([]);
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
      <Header title="Click (Snap)" showNotifications={false} showMessages={false} showGlobal={false} />
      
      <div className="px-4 py-6 pb-20 max-w-md mx-auto">
        {!selectedImage ? (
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
        ) : (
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
        )}
      </div>
    </div>
  );
};

export default Snap;