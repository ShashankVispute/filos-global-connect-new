import { useState } from "react";
import { Share2, MoreHorizontal, Plus, Palette, Pencil, LayoutGrid } from "lucide-react";
import SettingsModal from "@/components/profile/SettingsModal";
import ProfileCustomizeModal from "@/components/profile/ProfileCustomizeModal";

import ProfileCurrently from "@/components/profile/ProfileCurrently";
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

  const { profileId } = useCurrentProfileId();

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

  const switchToClassic = async () => {
    try {
      await updateProfile({ profile_mode: 'classic' } as any);
      toast.success('Switched to Classic profile');
      window.location.reload();
    } catch {
      toast.error('Could not switch profile mode');
    }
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
            onClick={switchToClassic}
            className={`p-2 rounded-full ${btnBg} transition-colors`}
            title="Switch to Classic profile"
          >
            <LayoutGrid size={18} className={iconColor} />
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
          >
            <MoreHorizontal size={18} className={iconColor} />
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
        {joinedText && (
          <p className={`text-xs font-semibold ${subtitleColor} transition-colors duration-500`}>{joinedText}</p>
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
    </div>
  );
};

export default Profile;
