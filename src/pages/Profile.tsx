import { useState, useEffect } from "react";
import { Settings, Grid, Trophy, Users, Palette, Sparkles } from "lucide-react";
import Header from "@/components/layout/Header";
import UserStats from "@/components/profile/UserStats";
import EditProfileModal from "@/components/profile/EditProfileModal";
import CreatorToolsModal from "@/components/profile/CreatorToolsModal";
import SettingsModal from "@/components/profile/SettingsModal";
import ProfileCustomizeModal from "@/components/profile/ProfileCustomizeModal";
import InterestsPicker from "@/components/profile/InterestsPicker";
import TopFriendsDisplay from "@/components/profile/TopFriendsDisplay";
import StatusEditor from "@/components/profile/StatusEditor";
import ProfileWidgets from "@/components/profile/ProfileWidgets";
import { useAppState } from "@/hooks/useAppState";
import { useProfileData, PROFILE_THEMES } from "@/hooks/useProfileData";
import { supabase } from "@/integrations/supabase/client";

const Profile = () => {
  const [activeTab, setActiveTab] = useState("posts");
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [creatorToolsOpen, setCreatorToolsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const { user, taggedPosts } = useAppState();

  // Get profile ID from DB
  const [profileId, setProfileId] = useState<string | null>(null);
  useEffect(() => {
    const fetchProfileId = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', 'priya_delhi')
        .maybeSingle();
      if (data) setProfileId(data.id);
    };
    fetchProfileId();
  }, []);

  const {
    theme, interests, topFriends, status, widgets, loading,
    updateTheme, updateInterests, updateStatus, toggleWidget,
    getThemeConfig,
  } = useProfileData(profileId);

  const themeConfig = getThemeConfig();

  const tabs = [
    { id: "posts", icon: Grid, label: "Posts" },
    { id: "achievements", icon: Trophy, label: "Achievements" },
    { id: "tagged", icon: Users, label: "Tagged" },
  ];

  const achievements = [
    { id: 1, title: "Trek Mount Everest", icon: "🏔️", date: "2024-05-15" },
    { id: 2, title: "Won Photography Competition", icon: "📸", date: "2024-03-20" },
    { id: 3, title: "Marathon Runner", icon: "🏃", date: "2024-01-10" },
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
    "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=200&h=200&fit=crop",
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
        {/* Themed Profile Header */}
        <div className={`relative overflow-hidden`}>
          <div className={`absolute inset-0 bg-gradient-to-br ${themeConfig.gradient} opacity-90`} />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />

          <div className="relative px-4 pt-6 pb-4">
            {/* Avatar + Name */}
            <div className="flex items-center gap-4 mb-3">
              <div className={`p-0.5 rounded-full bg-gradient-to-br ${themeConfig.gradient} shadow-glow`}>
                <img
                  src={user.avatar}
                  alt={user.username}
                  className="w-20 h-20 rounded-full border-3 border-background object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h1 className={`text-xl font-bold ${themeConfig.textColor}`}>{user.displayName}</h1>
                  {user.verified && (
                    <div className={`w-5 h-5 bg-gradient-to-br ${themeConfig.gradient} rounded-full flex items-center justify-center shadow-sm`}>
                      <span className="text-[10px] text-white">✓</span>
                    </div>
                  )}
                </div>
                <p className={`text-sm ${themeConfig.textColor} opacity-80`}>@{user.username}</p>
                <p className={`text-xs ${themeConfig.textColor} opacity-60`}>{user.location}</p>
              </div>
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => setCustomizeOpen(true)}
                  className="p-2 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
                >
                  <Palette size={16} className="text-white" />
                </button>
                <button
                  onClick={() => setSettingsOpen(true)}
                  className="p-2 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
                >
                  <Settings size={16} className="text-white" />
                </button>
              </div>
            </div>

            {/* Bio */}
            <p className={`text-sm ${themeConfig.textColor} opacity-90 mb-3`}>{user.bio}</p>

            {/* Status */}
            <StatusEditor status={status} onSave={updateStatus} />
          </div>
        </div>

        {/* Interests */}
        {interests.length > 0 && (
          <div className="px-4 py-3">
            <InterestsPicker selected={interests} onChange={() => {}} compact />
          </div>
        )}

        {/* Top Friends */}
        {topFriends.length > 0 && (
          <div className="px-4 py-3 border-t border-border/50">
            <TopFriendsDisplay friends={topFriends} themeGradient={themeConfig.gradient} />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 px-4 py-3">
          <button
            onClick={() => setEditProfileOpen(true)}
            className={`flex-1 py-2 bg-gradient-to-r ${themeConfig.gradient} text-white rounded-xl font-medium shadow-medium hover:shadow-glow hover:scale-[1.02] transition-all duration-300 text-sm`}
          >
            Edit Profile
          </button>
          <button
            onClick={() => setCreatorToolsOpen(true)}
            className="flex-1 py-2 bg-secondary text-secondary-foreground rounded-xl font-medium hover:bg-accent hover:text-accent-foreground hover:scale-[1.02] transition-all duration-300 text-sm"
          >
            Creator Tools
          </button>
        </div>

        {/* Stats */}
        <UserStats stats={user.stats} className="px-4 border-t border-b border-border" />

        {/* Widgets */}
        {!loading && (
          <div className="px-4 py-3 space-y-2">
            <ProfileWidgets
              widgets={widgets}
              themeGradient={themeConfig.gradient}
              recentPosts={userPosts.slice(0, 3)}
              achievements={achievements.map(a => ({ title: a.title, icon: a.icon }))}
            />
          </div>
        )}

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
              <div key={index} className="aspect-square relative overflow-hidden rounded-sm">
                <img
                  src={imageUrl}
                  alt={`Post ${index + 1}`}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors" />
              </div>
            ))}
          </div>
        )}

        {activeTab === "achievements" && (
          <div className="p-4 space-y-3">
            {achievements.map((achievement) => (
              <div key={achievement.id} className="glass p-4 rounded-xl border border-border/20 flex items-center gap-4 hover:bg-muted/50 transition-colors">
                <div className="text-4xl">{achievement.icon}</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{achievement.title}</h3>
                  <p className="text-sm text-muted-foreground">{achievement.date}</p>
                </div>
              </div>
            ))}
          </div>
        )}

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
      <EditProfileModal open={editProfileOpen} onOpenChange={setEditProfileOpen} user={user} />
      <CreatorToolsModal open={creatorToolsOpen} onOpenChange={setCreatorToolsOpen} />
      <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
      <ProfileCustomizeModal
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        theme={theme}
        interests={interests}
        widgets={widgets}
        onThemeChange={updateTheme}
        onInterestsChange={updateInterests}
        onWidgetToggle={toggleWidget}
      />
    </div>
  );
};

export default Profile;
