import { useCallback, useEffect, useState } from 'react';
import FollowListModal, { type FollowTab } from '@/components/profile/FollowListModal';
import { Settings, Grid3x3, Film, Bookmark, Pencil, Share2, Plus, Link as LinkIcon, Sparkles } from 'lucide-react';
import { useUserProfile } from '@/hooks/useUserProfile';
import { useCurrentProfileId } from '@/hooks/useCurrentProfileId';
import { useUITheme, setUIThemeForProfile, type UITheme } from '@/hooks/useUITheme';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import SettingsModal from '@/components/profile/SettingsModal';
import EditProfileModal from '@/components/profile/EditProfileModal';
import CreatePostModal from '@/components/profile/CreatePostModal';
import ProfileSkeleton from '@/components/skeletons/ProfileSkeleton';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const ClassicProfile = () => {
  const { profileId } = useCurrentProfileId();
  const { profile, photos, clips, loading, updateProfile, createPost } = useUserProfile(profileId);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followModalOpen, setFollowModalOpen] = useState(false);
  const [followModalTab, setFollowModalTab] = useState<FollowTab>('followers');

  const loadFollowCounts = useCallback(async () => {
    if (!profileId) return;
    const [followersRes, followingRes] = await Promise.all([
      (supabase as any).from('profile_follows').select('id', { count: 'exact', head: true }).eq('following_profile_id', profileId),
      (supabase as any).from('profile_follows').select('id', { count: 'exact', head: true }).eq('follower_profile_id', profileId),
    ]);
    setFollowersCount(followersRes.count || 0);
    setFollowingCount(followingRes.count || 0);
  }, [profileId]);

  useEffect(() => {
    loadFollowCounts();
  }, [loadFollowCounts]);
  const [createOpen, setCreateOpen] = useState(false);

  useUITheme((profile?.ui_theme ?? 'light') as UITheme);

  if (loading || !profile) return <ProfileSkeleton />;

  const isDark = (profile.ui_theme ?? 'light') === 'dark';

  const switchToExpressive = async () => {
    await updateProfile({ profile_mode: 'expressive' } as any);
    toast.success('Switched to Expressive profile');
    window.location.reload();
  };

  const toggleDark = async () => {
    if (!profileId) return;
    const next: UITheme = isDark ? 'light' : 'dark';
    await setUIThemeForProfile(profileId, next);
    await updateProfile({ ui_theme: next } as any);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/creator/${profile.id}`;
    try {
      if (navigator.share) await navigator.share({ title: profile.display_name, url });
      else await navigator.clipboard.writeText(url);
      toast.success('Profile link copied');
    } catch { /* cancelled */ }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/85 backdrop-blur border-b border-border">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <h1 className="text-lg font-semibold">@{profile.username}</h1>
          <div className="flex items-center gap-1">
            <button
              onClick={switchToExpressive}
              className="p-2 rounded-full hover:bg-muted transition-colors"
              title="Switch to Expressive profile"
            >
              <Sparkles size={18} />
            </button>
            <button
              onClick={() => setCreateOpen(true)}
              className="p-2 rounded-full hover:bg-muted transition-colors"
            >
              <Plus size={20} />
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-full hover:bg-muted transition-colors"
            >
              <Settings size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pb-24">
        {/* Profile head */}
        <section className="py-6 flex items-start gap-6">
          <img
            src={profile.avatar_url || 'https://via.placeholder.com/96'}
            alt={profile.display_name}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover ring-2 ring-border"
          />
          <div className="flex-1">
            <div className="grid grid-cols-3 gap-2 sm:gap-6 text-center">
              <Stat label="posts" value={photos.length + clips.length} />
              <button type="button" onClick={() => { setFollowModalTab('followers'); setFollowModalOpen(true); }} className="hover:opacity-80">
                <Stat label="followers" value={followersCount} />
              </button>
              <button type="button" onClick={() => { setFollowModalTab('following'); setFollowModalOpen(true); }} className="hover:opacity-80">
                <Stat label="following" value={followingCount} />
              </button>
            </div>
          </div>
        </section>

        {/* Bio */}
        <section className="space-y-1 pb-4">
          <h2 className="font-semibold">{profile.display_name}</h2>
          {profile.bio && <p className="text-sm whitespace-pre-line">{profile.bio}</p>}
          {profile.website && (
            <a
              href={profile.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              <LinkIcon size={12} />
              {profile.website.replace(/^https?:\/\//, '')}
            </a>
          )}
        </section>

        {/* Actions */}
        <section className="grid grid-cols-3 gap-2 pb-4">
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)} className="gap-1">
            <Pencil size={14} /> Edit
          </Button>
          <Button variant="secondary" size="sm" onClick={handleShare} className="gap-1">
            <Share2 size={14} /> Share
          </Button>
          <div className="flex items-center justify-center gap-2 rounded-md bg-secondary text-secondary-foreground text-xs">
            <span>Dark</span>
            <Switch checked={isDark} onCheckedChange={toggleDark} />
          </div>
        </section>

        {/* Tabs */}
        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-transparent border-t border-border rounded-none h-12">
            <TabsTrigger value="posts" className="data-[state=active]:border-t-2 data-[state=active]:border-foreground rounded-none">
              <Grid3x3 size={18} />
            </TabsTrigger>
            <TabsTrigger value="reels" className="data-[state=active]:border-t-2 data-[state=active]:border-foreground rounded-none">
              <Film size={18} />
            </TabsTrigger>
            <TabsTrigger value="saved" className="data-[state=active]:border-t-2 data-[state=active]:border-foreground rounded-none">
              <Bookmark size={18} />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="mt-1">
            <Grid items={photos.map(p => p.media_url || p.thumbnail_url || '')} emptyLabel="No posts yet" />
          </TabsContent>
          <TabsContent value="reels" className="mt-1">
            <Grid items={clips.map(c => c.thumbnail_url || c.media_url || '')} emptyLabel="No reels yet" />
          </TabsContent>
          <TabsContent value="saved" className="mt-1">
            <SavedGrid profileId={profileId} />
          </TabsContent>
        </Tabs>
      </main>

      <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
      <EditProfileModal
        open={editOpen}
        onOpenChange={setEditOpen}
        profile={profile as any}
        onSave={async (u) => { await updateProfile(u); toast.success('Profile updated'); }}
      />
      <CreatePostModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreatePost={createPost}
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
    </div>
  );
};

const Stat = ({ label, value }: { label: string; value: number }) => (
  <div>
    <div className="font-semibold">{value}</div>
    <div className="text-xs text-muted-foreground">{label}</div>
  </div>
);

const Grid = ({ items, emptyLabel }: { items: string[]; emptyLabel: string }) => {
  if (!items.length) {
    return <div className="py-16 text-center text-sm text-muted-foreground">{emptyLabel}</div>;
  }
  return (
    <div className="grid grid-cols-3 gap-1">
      {items.map((src, i) => (
        <div key={i} className="aspect-square bg-muted overflow-hidden">
          {src ? <img src={src} alt="" className="w-full h-full object-cover" loading="lazy" /> : null}
        </div>
      ))}
    </div>
  );
};

const SavedGrid = ({ profileId }: { profileId: string | null }) => {
  const [items, setItems] = useState<string[]>([]);
  useEffect(() => {
    if (!profileId) return;
    let active = true;
    (async () => {
      const { data: saves } = await supabase
        .from('post_saves')
        .select('post_id')
        .eq('profile_id', profileId);
      const ids = (saves ?? []).map((s: any) => s.post_id);
      if (!ids.length || !active) return;
      const { data: posts } = await supabase
        .from('posts')
        .select('media_url, thumbnail_url')
        .in('id', ids);
      if (!active) return;
      setItems((posts ?? []).map((p: any) => p.media_url || p.thumbnail_url).filter(Boolean));
    })();
    return () => { active = false; };
  }, [profileId]);
  return <Grid items={items} emptyLabel="Nothing saved yet" />;
};

export default ClassicProfile;