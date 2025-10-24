import { useState } from "react";
import { Settings, Grid, Heart, Bookmark, Users, Star, Zap } from "lucide-react";
import Header from "@/components/layout/Header";
import UserStats from "@/components/profile/UserStats";
import EditProfileModal from "@/components/profile/EditProfileModal";
import CreatorToolsModal from "@/components/profile/CreatorToolsModal";
import { useAppState } from "@/hooks/useAppState";

const Profile = () => {
  const [activeTab, setActiveTab] = useState("posts");
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [creatorToolsOpen, setCreatorToolsOpen] = useState(false);
  const { user, likedPosts, savedPosts, taggedPosts } = useAppState();

  const tabs = [
    { id: "posts", icon: Grid, label: "Posts" },
    { id: "liked", icon: Heart, label: "Liked" },
    { id: "saved", icon: Bookmark, label: "Saved" },
    { id: "tagged", icon: Users, label: "Tagged" },
  ];

  const userPosts = [
    "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1519904981063-b0cf448d479e?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1542391481-52d4e84b2943?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=200&h=200&fit=crop"
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header 
        title={user.username} 
        showNotifications={false} 
        showMessages={false}
        showGlobal={false}
      />
      
      <div className="pb-20 max-w-md mx-auto">
        {/* Profile Header */}
        <div className="px-4 py-6">
          <div className="flex items-center gap-4 mb-4">
            <img
              src={user.avatar}
              alt={user.username}
              className="w-20 h-20 rounded-full border-4 border-gradient-primary"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-xl font-bold text-foreground">{user.displayName}</h1>
                {user.verified && (
                  <div className="w-5 h-5 bg-gradient-primary rounded-full flex items-center justify-center">
                    <span className="text-xs text-primary-foreground">✓</span>
                  </div>
                )}
              </div>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
              <p className="text-sm text-muted-foreground">{user.location}</p>
            </div>
            <button className="p-2 hover:bg-muted rounded-full transition-colors">
              <Settings size={20} className="text-muted-foreground" />
            </button>
          </div>

          {/* Bio */}
          <p className="text-sm text-foreground mb-4">{user.bio}</p>

          {/* Action Buttons */}
          <div className="flex gap-2 mb-4">
            <button 
              onClick={() => setEditProfileOpen(true)}
              className="flex-1 py-2 bg-gradient-primary text-primary-foreground rounded-lg font-medium shadow-medium hover:shadow-glow hover:scale-105 transition-all duration-300"
            >
              Edit Profile
            </button>
            <button 
              onClick={() => setCreatorToolsOpen(true)}
              className="flex-1 py-2 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-accent hover:text-accent-foreground hover:scale-105 transition-all duration-300"
            >
              Creator Tools
            </button>
          </div>
        </div>
        
        {/* Snap Score Section */}
        <div className="px-4 py-4 border-t border-border">
          <div className="glass p-4 rounded-2xl border border-border/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center">
                  <Star size={20} className="text-primary-foreground" />
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Snap Score</div>
                  <div className="text-2xl font-bold text-primary">{user.snapScore?.toLocaleString() || '0'}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-gold mb-1">
                  <Zap size={14} />
                  <span className="text-sm font-semibold">7 day streak</span>
                </div>
                <div className="text-xs text-muted-foreground">45 total snaps</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <UserStats stats={user.stats} className="px-4 border-t border-b border-border" />

        {/* Tabs */}
        <div className="flex border-b border-border">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-1 py-3 border-b-2 transition-colors ${
                  isActive 
                    ? "border-primary text-primary" 
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon size={16} />
                <span className="text-xs font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Grid */}
        {activeTab === "posts" && (
          <div className="grid grid-cols-3 gap-1 p-1">
            {userPosts.map((imageUrl, index) => (
              <div key={index} className="aspect-square relative overflow-hidden">
                <img
                  src={imageUrl}
                  alt={`Post ${index + 1}`}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors"></div>
              </div>
            ))}
          </div>
        )}

        {/* Liked Posts */}
        {activeTab === "liked" && (
          <div className="grid grid-cols-3 gap-1 p-1">
            {likedPosts.length > 0 ? (
              likedPosts.map((post, index) => (
                <div key={post.id} className="aspect-square relative overflow-hidden">
                  <img
                    src={post.content.media[0]}
                    alt={`Liked post ${index + 1}`}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors"></div>
                </div>
              ))
            ) : (
              <div className="col-span-3 flex flex-col items-center justify-center py-16 px-4">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                  <Heart size={24} className="text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">No liked posts yet</h3>
                <p className="text-sm text-muted-foreground text-center">Posts you like will appear here</p>
              </div>
            )}
          </div>
        )}

        {/* Saved Posts */}
        {activeTab === "saved" && (
          <div className="grid grid-cols-3 gap-1 p-1">
            {savedPosts.length > 0 ? (
              savedPosts.map((post, index) => (
                <div key={post.id} className="aspect-square relative overflow-hidden">
                  <img
                    src={post.content.media[0]}
                    alt={`Saved post ${index + 1}`}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors"></div>
                </div>
              ))
            ) : (
              <div className="col-span-3 flex flex-col items-center justify-center py-16 px-4">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                  <Bookmark size={24} className="text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">No saved posts yet</h3>
                <p className="text-sm text-muted-foreground text-center">Save posts to view them later</p>
              </div>
            )}
          </div>
        )}

        {/* Tagged Posts */}
        {activeTab === "tagged" && (
          <div className="grid grid-cols-3 gap-1 p-1">
            {taggedPosts.length > 0 ? (
              taggedPosts.map((post, index) => (
                <div key={post.id} className="aspect-square relative overflow-hidden">
                  <img
                    src={post.content.media[0]}
                    alt={`Tagged post ${index + 1}`}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors"></div>
                </div>
              ))
            ) : (
              <div className="col-span-3 flex flex-col items-center justify-center py-16 px-4">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                  <Users size={24} className="text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">No tagged posts yet</h3>
                <p className="text-sm text-muted-foreground text-center">Posts you're tagged in will appear here</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <EditProfileModal 
        open={editProfileOpen} 
        onOpenChange={setEditProfileOpen}
        user={user}
      />
      <CreatorToolsModal 
        open={creatorToolsOpen} 
        onOpenChange={setCreatorToolsOpen}
      />
    </div>
  );
};

export default Profile;