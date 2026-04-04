import { useState, useEffect } from "react";
import { Share2, MoreHorizontal, Plus, Palette, Pencil } from "lucide-react";
import SettingsModal from "@/components/profile/SettingsModal";
import ProfileCustomizeModal from "@/components/profile/ProfileCustomizeModal";
import ProfileInfoCard from "@/components/profile/ProfileInfoCard";
import ProfileCurrently from "@/components/profile/ProfileCurrently";
import ProfileContentTabs from "@/components/profile/ProfileContentTabs";
import EditProfileModal from "@/components/profile/EditProfileModal";
import CreatePostModal from "@/components/profile/CreatePostModal";
import StatusEditor from "@/components/profile/StatusEditor";
import { useProfileData } from "@/hooks/useProfileData";
import { useUserProfile } from "@/hooks/useUserProfile";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

const Profile = () => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);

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

  if (loading || !profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading profile...</div>
      </div>
    );
  }

  const joinedText = profile.joined_at
    ? `joined ${formatDistanceToNow(new Date(profile.joined_at), { addSuffix: false })} ago`
    : '';

  return (
    <div className="min-h-screen" style={{ background: `linear-gradient(180deg, hsl(260, 100%, 50%) 0%, hsl(80, 100%, 50%) 30%, hsl(80, 100%, 50%) 100%)` }}>
      {/* Top Bar */}
      <div className="px-4 pt-4 pb-2 flex items-center justify-between">
        <div />
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCustomizeOpen(true)}
            className="p-2 rounded-full bg-white/20 backdrop-blur-sm"
          >
            <Palette size={18} className="text-white" />
          </button>
          <button
            onClick={handleShareProfile}
            className="p-2 rounded-full bg-white/20 backdrop-blur-sm"
          >
            <Share2 size={18} className="text-white" />
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded-full bg-white/20 backdrop-blur-sm"
          >
            <MoreHorizontal size={18} className="text-white" />
          </button>
        </div>
      </div>

      {/* Header: Name + Online */}
      <div className="px-5 pb-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-black text-[hsl(0,0%,10%)]">{profile.display_name}</h1>
          <button
            onClick={() => setEditProfileOpen(true)}
            className="p-1.5 rounded-full bg-white/20 backdrop-blur-sm"
            aria-label="Edit profile"
          >
            <Pencil size={12} className="text-[hsl(0,0%,15%)]" />
          </button>
          {profile.is_online && (
            <div className="w-3 h-3 rounded-full bg-green-400 border-2 border-white shadow-sm" />
          )}
        </div>
        {joinedText && (
          <p className="text-xs font-semibold text-[hsl(0,100%,45%)]">{joinedText}</p>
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
          <ProfileInfoCard profile={profile} />
        </div>

        {/* About Me */}
        {profile.bio && (
          <div className="rounded-2xl bg-[hsl(180,60%,75%)] p-4">
            <p className="text-xs font-bold text-[hsl(180,30%,25%)] mb-1 lowercase">about me</p>
            <p className="text-sm text-[hsl(180,30%,15%)]">{profile.bio}</p>
          </div>
        )}

        {/* Status */}
        <div className="rounded-2xl bg-[hsl(180,60%,75%)] p-3">
          <StatusEditor status={status} onSave={updateStatus} />
        </div>

        {/* Currently Section */}
        <ProfileCurrently profile={profile} interests={interests} />

        {/* Content Tabs */}
        <div className="bg-background rounded-2xl overflow-hidden shadow-sm border border-border/30">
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
