import { useState } from "react";
import { Camera, Video, Image, Music, Sparkles, Globe2 } from "lucide-react";
import Header from "@/components/layout/Header";
import { mockLanguages } from "@/data/mockData";

const Create = () => {
  const [selectedType, setSelectedType] = useState<"post" | "reel" | "story">("post");
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [caption, setCaption] = useState("");

  const createTypes = [
    { id: "post", label: "Post", icon: Image, description: "Share photos and videos" },
    { id: "reel", label: "Reel", icon: Video, description: "Create short videos" },
    { id: "story", label: "Story", icon: Camera, description: "Share moments" },
  ];

  const mediaOptions = [
    { icon: Camera, label: "Take Photo", color: "bg-blue-500" },
    { icon: Video, label: "Record Video", color: "bg-red-500" },
    { icon: Image, label: "From Gallery", color: "bg-green-500" },
    { icon: Music, label: "Add Music", color: "bg-purple-500" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header title="Create" showNotifications={false} showMessages={false} showGlobal={false} />
      
      <div className="px-4 py-6 pb-20 max-w-md mx-auto">
        {/* Content Type Selection */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-3">What do you want to create?</h2>
          <div className="grid grid-cols-3 gap-3">
            {createTypes.map((type) => {
              const Icon = type.icon;
              const isSelected = selectedType === type.id;
              
              return (
                <button
                  key={type.id}
                  onClick={() => setSelectedType(type.id as any)}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    isSelected 
                      ? "border-primary bg-primary/5 shadow-cultural" 
                      : "border-border bg-card hover:border-primary/30"
                  }`}
                >
                  <Icon size={24} className={`mx-auto mb-2 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                  <div className={`text-sm font-medium ${isSelected ? "text-primary" : "text-foreground"}`}>
                    {type.label}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {type.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Media Upload Area */}
        <div className="mb-6">
          <div className="border-2 border-dashed border-border rounded-xl p-8 text-center bg-muted/30">
            <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
              <Image size={24} className="text-primary-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              {selectedType === "post" && "Add photos or videos"}
              {selectedType === "reel" && "Create your reel"}
              {selectedType === "story" && "Share your story"}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {selectedType === "post" && "Upload up to 10 photos or 1 video"}
              {selectedType === "reel" && "Record or upload a video (15-90 seconds)"}
              {selectedType === "story" && "Share a moment that disappears in 24h"}
            </p>
            
            {/* Media Options */}
            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
              {mediaOptions.map((option, index) => {
                const Icon = option.icon;
                return (
                  <button
                    key={index}
                    className={`flex items-center gap-2 p-3 rounded-lg text-white font-medium transition-transform hover:scale-105 ${option.color}`}
                  >
                    <Icon size={16} />
                    <span className="text-sm">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Caption Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-2">
            Caption
          </label>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write a caption... #hashtags #culture #india"
            className="w-full p-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all resize-none"
            rows={3}
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-muted-foreground">
              {caption.length}/2200 characters
            </span>
            <button className="flex items-center gap-1 text-xs text-primary hover:text-primary/80">
              <Sparkles size={12} />
              AI Suggestions
            </button>
          </div>
        </div>

        {/* Language Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-2">
            Primary Language
          </label>
          <div className="relative">
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full p-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none"
            >
              {mockLanguages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </option>
              ))}
            </select>
            <Globe2 size={16} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Advanced Options */}
        <div className="space-y-4 mb-8">
          <div className="flex items-center justify-between p-3 bg-card rounded-xl border border-border">
            <div>
              <div className="text-sm font-medium text-foreground">Add Location</div>
              <div className="text-xs text-muted-foreground">Let people know where this was taken</div>
            </div>
            <button className="text-primary hover:text-primary/80 text-sm font-medium">
              Add
            </button>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-card rounded-xl border border-border">
            <div>
              <div className="text-sm font-medium text-foreground">Tag Products</div>
              <div className="text-xs text-muted-foreground">Tag items to boost your Filos Coins</div>
            </div>
            <button className="text-primary hover:text-primary/80 text-sm font-medium">
              Tag
            </button>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-card rounded-xl border border-border">
            <div>
              <div className="text-sm font-medium text-foreground">Accessibility</div>
              <div className="text-xs text-muted-foreground">Add alt text for screen readers</div>
            </div>
            <button className="text-primary hover:text-primary/80 text-sm font-medium">
              Add
            </button>
          </div>
        </div>

        {/* Share Button */}
        <button className="w-full py-3 bg-gradient-primary text-primary-foreground rounded-xl font-semibold shadow-cultural hover:shadow-elevated transition-all duration-300 transform hover:scale-[1.02]">
          Share {selectedType === "post" ? "Post" : selectedType === "reel" ? "Reel" : "Story"}
        </button>
      </div>
    </div>
  );
};

export default Create;