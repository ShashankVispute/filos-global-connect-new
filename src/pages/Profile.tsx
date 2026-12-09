import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Share2, MoreHorizontal, Plus, Palette, Pencil, Moon, Sun, Globe, LogOut, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import FollowListModal, { type FollowTab } from "@/components/profile/FollowListModal";
import SettingsModal from "@/components/profile/SettingsModal";
import ProfileCustomizeModal from "@/components/profile/ProfileCustomizeModal";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuthContext } from "@/contexts/AuthContext";

import ProfileCurrently from "@/components/profile/ProfileCurrently";
import ConcertMemories from "@/components/profile/ConcertMemories";
import ProfileContentTabs from "@/components/profile/ProfileContentTabs";
import EditProfileModal from "@/components/profile/EditProfileModal";
import CreatePostModal from "@/components/profile/CreatePostModal";
import StatusEditor from "@/components/profile/StatusEditor";
import { useProfileData } from "@/hooks/useProfileData";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useCurrentProfileId } from "@/hooks/useCurrentProfileId";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import ProfileSkeleton from "@/components/skeletons/ProfileSkeleton";

const Profile = () => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [darkTheme, setDarkTheme] = useState(() =>
    document.documentElement.classList.contains("dark")
  );
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followModalOpen, setFollowModalOpen] = useState(false);
  const [followModalTab, setFollowModalTab] = useState<FollowTab>("followers");

  const navigate = useNavigate();
  const { signOut } = useAuthContext();
  const { profileId } = useCurrentProfileId();

  const loadFollowCounts = useCallback(async () => {
    if (!profileId) return;
    const [followersRes, followingRes] = await Promise.all([
      (supabase as any).from("profile_follows").select("id", { count: "exact", head: true }).eq("following_profile_id", profileId),
      (supabase as any).from("profile_follows").select("id", { count: "exact", head: true }).eq("follower_profile_id", profileId),
    ]);
    setFollowersCount(followersRes.count || 0);
    setFollowingCount(followingRes.count || 0);
  }, [profileId]);

  useEffect(() => {
    loadFollowCounts();
  }, [loadFollowCounts]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      toast.success("Logged out successfully");
      navigate("/auth/login", { replace: true });
    } catch (err) {
      console.error("Logout error", err);
      toast.error("Failed to sign out. Please try again.");
    } finally {
      setIsLoggingOut(false);
      setLogoutConfirmOpen(false);
    }
  };

  const {
    theme, interests, status, widgets, loading: profileDataLoading,
    updateTheme, updateInterests, updateStatus, toggleWidget,
    getThemeConfig,
  } = useProfileData(profileId);

  const {
    profile, photos, clips, thoughts, loading: userLoading,
    createPost, deletePost, updateProfile,
  } = useUserProfile(profileId);

  const themeConfig = getThemeConfig();
  const loading = profileDataLoading || userLoading;

  const handleDeletePost = async (postId: string) => {
    try {
      await deletePost(postId);
      toast.success('Post deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleUpdateProfile = async (updates: Parameters<typeof updateProfile>[0]) => {
    try {
      await updateProfile(updates);
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
      throw new Error('update_failed');
    }
  };

  const handleShareProfile = async () => {
    const profileUrl = `${window.location.origin}/creator/${profile.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${profile.display_name} on Filos`,
          url: profileUrl,
        });
      } else {
        await navigator.clipboard.writeText(profileUrl);
      }
      toast.success('Profile link ready to share');
    } catch {
      toast.error('Share cancelled');
    }
  };

  const toggleGlobalDarkTheme = () => {
    const next = !darkTheme;
    setDarkTheme(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("filos_color_theme", next ? "dark" : "light");
    } catch {
      // ignore
    }
    toast.success(next ? "Dark theme enabled across app" : "Light theme enabled");
  };

  if (loading || !profile) {
    return <ProfileSkeleton />;
  }

  const joinedText = profile.joined_at
    ? `joined ${formatDistanceToNow(new Date(profile.joined_at), { addSuffix: false })} ago`
    : '';

  const isDark = themeConfig.textColor === 'text-white';
  const nameColor = isDark ? 'text-white' : 'text-gray-900';
  const subtitleColor = isDark ? 'text-white/70' : 'text-gray-600';
  const iconColor = isDark ? 'text-white' : 'text-gray-800';
  const btnBg = isDark ? 'bg-white/20 backdrop-blur-sm' : 'bg-black/10 backdrop-blur-sm';

  return (
    <div
      className="min-h-screen transition-all duration-500 ease-in-out"
      style={{ background: themeConfig.cssGradient }}
    >
      {/* Top Bar */}
      <div className="px-4 pt-4 pb-2 flex items-center justify-between">
        <div />
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCustomizeOpen(true)}
            className={`p-2 rounded-full ${btnBg} transition-colors`}
          >
            <Palette size={18} className={iconColor} />
          </button>
          <button
            onClick={toggleGlobalDarkTheme}
            className={`p-2 rounded-full ${btnBg} transition-colors`}
            title={darkTheme ? "Switch to Light theme" : "Switch to Dark theme"}
            aria-label={darkTheme ? "Switch to Light theme" : "Switch to Dark theme"}
          >
            {darkTheme ? <Sun size={18} className={iconColor} /> : <Moon size={18} className={iconColor} />}
          </button>
          <button
            onClick={handleShareProfile}
            className={`p-2 rounded-full ${btnBg} transition-colors`}
          >
            <Share2 size={18} className={iconColor} />
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className={`p-2 rounded-full ${btnBg} transition-colors`}
            title="Settings"
          >
            <MoreHorizontal size={18} className={iconColor} />
          </button>
          <button
            onClick={() => setLogoutConfirmOpen(true)}
            className={`p-2 rounded-full ${btnBg} hover:bg-destructive/20 transition-colors`}
            title="Log Out"
          >
            <LogOut size={18} className={iconColor} />
          </button>
        </div>
      </div>

      {/* Header: Name + Online */}
      <div className="px-5 pb-1">
        <div className="flex items-center gap-2">
          <h1 className={`text-2xl font-black ${nameColor} transition-colors duration-500`}>{profile.display_name}</h1>
          <button
            onClick={() => setEditProfileOpen(true)}
            className={`p-1.5 rounded-full ${btnBg}`}
            aria-label="Edit profile"
          >
            <Pencil size={12} className={iconColor} />
          </button>
          {profile.is_online && (
            <div className="w-3 h-3 rounded-full bg-green-400 border-2 border-white shadow-sm" />
          )}
        </div>
        <p className={`text-xs font-semibold ${subtitleColor} transition-colors duration-500`}>@{profile.username}</p>
        {joinedText && (
          <p className={`text-xs ${subtitleColor} transition-colors duration-500`}>{joinedText}</p>
        )}
      </div>

      <div className="pb-24 max-w-md mx-auto px-4 space-y-3 mt-2">
        {/* Avatar + Info Card Row */}
        <div className="flex gap-3 items-start">
          {/* Avatar */}
          <div className="relative shrink-0">
            <div className={`p-1 rounded-2xl bg-gradient-to-br ${themeConfig.gradient}`}>
              <img
                src={profile.avatar_url || 'https://via.placeholder.com/100'}
                alt={profile.display_name}
                className="w-24 h-24 rounded-xl object-cover border-2 border-white"
              />
            </div>
          </div>

          {/* Info Card */}
          <div className={`flex-1 rounded-2xl ${themeConfig.cardStyle} p-4 text-sm ${themeConfig.textColor} transition-all duration-500`}>
            {profile.age && (
              <div className="flex gap-2">
                <span className="font-bold">age</span>
                <span>{profile.age}</span>
              </div>
            )}
            {profile.birthday && (
              <div className="flex gap-2">
                <span className="font-bold">birthday</span>
                <span>{profile.birthday}</span>
              </div>
            )}
            {profile.gender && (
              <div className="flex gap-2">
                <span className="font-bold">gender</span>
                <span>{profile.gender}</span>
              </div>
            )}
            {profile.relationship_status && (
              <div className="flex gap-2">
                <span className="font-bold">relationship status</span>
                <span className="tracking-widest">{profile.relationship_status}</span>
              </div>
            )}
            {(profile as any).website && (
              <div className="flex gap-2 items-center mt-1">
                <Globe size={12} className="shrink-0 opacity-70" />
                <a
                  href={(profile as any).website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs underline underline-offset-2 truncate opacity-80 hover:opacity-100"
                >
                  {(profile as any).website.replace(/^https?:\/\//, '')}
                </a>
              </div>
            )}
            <div className="mt-3 flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => { setFollowModalTab("followers"); setFollowModalOpen(true); }}
                className="hover:underline text-left"
              >
                <strong>{followersCount}</strong> followers
              </button>
              <button
                type="button"
                onClick={() => { setFollowModalTab("following"); setFollowModalOpen(true); }}
                className="hover:underline text-left"
              >
                <strong>{followingCount}</strong> following
              </button>
            </div>
          </div>
        </div>

        {/* About Me */}
        {profile.bio && (
          <div className={`rounded-2xl ${themeConfig.cardStyle} p-4 transition-all duration-500`}>
            <p className={`text-xs font-bold ${themeConfig.textColor} opacity-70 mb-1 lowercase`}>about me</p>
            <p className={`text-sm ${themeConfig.textColor}`}>{profile.bio}</p>
          </div>
        )}

        {/* Status */}
        <div className={`rounded-2xl ${themeConfig.cardStyle} p-3 transition-all duration-500`}>
          <StatusEditor status={status} onSave={updateStatus} />
        </div>

        {/* Currently Section */}
        <ProfileCurrently profile={profile} interests={interests} />

        {/* Event Memories: Concerts & Shows */}
        <ConcertMemories
          profileId={profile.id}
          isDark={isDark}
          cardStyle={themeConfig.cardStyle}
        />

        {/* Content Tabs */}
        <div className={`${themeConfig.cardStyle} rounded-2xl overflow-hidden transition-all duration-500`}>
          <ProfileContentTabs
            photos={photos}
            clips={clips}
            thoughts={thoughts}
            onDeletePost={handleDeletePost}
          />
        </div>
      </div>

      {/* FAB - Create Post */}
      <button
        onClick={() => setCreatePostOpen(true)}
        className={`fixed bottom-24 right-5 w-14 h-14 rounded-full bg-gradient-to-br ${themeConfig.gradient} text-white shadow-lg flex items-center justify-center hover:scale-110 transition-transform z-50`}
      >
        <Plus size={24} />
      </button>

      {/* Modals */}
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
      <CreatePostModal
        open={createPostOpen}
        onOpenChange={setCreatePostOpen}
        onCreatePost={createPost}
      />
      <EditProfileModal
        open={editProfileOpen}
        onOpenChange={setEditProfileOpen}
        profile={profile}
        onSave={handleUpdateProfile}
      />

      <FollowListModal
        open={followModalOpen}
        onOpenChange={setFollowModalOpen}
        targetProfileId={profile.id}
        currentProfileId={profile.id}
        username={profile.username}
        initialTab={followModalTab}
        onCountsChange={loadFollowCounts}
      />

      {/* Logout Confirmation Dialog */}
      <Dialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <DialogContent className="max-w-xs sm:max-w-sm rounded-2xl p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive mx-auto flex items-center justify-center mb-3">
            <LogOut size={24} />
          </div>
          <DialogHeader>
            <DialogTitle className="text-center text-lg font-bold">Log out of Filos?</DialogTitle>
            <DialogDescription className="text-center text-sm text-muted-foreground">
              Are you sure you want to sign out? You'll need to log back in to access your profile.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 mt-4">
            <Button
              variant="outline"
              className="flex-1 rounded-xl"
              disabled={isLoggingOut}
              onClick={() => setLogoutConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1 rounded-xl font-semibold gap-1.5"
              disabled={isLoggingOut}
              onClick={handleLogout}
            >
              {isLoggingOut ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Logging out...
                </>
              ) : (
                <>
                  <LogOut size={16} />
                  Log Out
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Profile;
