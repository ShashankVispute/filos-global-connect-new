import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Share2, UserPlus, UserMinus, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { clipsApi } from "@/services/clipsApi";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import ProfileSkeleton from "@/components/skeletons/ProfileSkeleton";
import ProfileCurrently from "@/components/profile/ProfileCurrently";
import ProfileContentTabs from "@/components/profile/ProfileContentTabs";
import StatusEditor from "@/components/profile/StatusEditor";
import FollowListModal, { type FollowTab } from "@/components/profile/FollowListModal";
import { INTEREST_OPTIONS, PROFILE_THEMES, type ProfileStatus } from "@/hooks/useProfileData";
import { toast } from "sonner";
import type { UserPost, UserProfile } from "@/hooks/useUserProfile";

interface CreatorProfileData {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  age: number | null;
  birthday: string | null;
  gender: string | null;
  relationship_status: string | null;
  is_online: boolean;
  joined_at: string | null;
  currently_watching: string | null;
  currently_watching_cover: string | null;
  currently_listening_title: string | null;
  currently_listening_artist: string | null;
  currently_listening_cover: string | null;
  is_private?: boolean;
}

const CreatorProfile = () => {
  const { profileId, username } = useParams();
  const navigate = useNavigate();

  const [currentProfileId, setCurrentProfileId] = useState("");
  const [creator, setCreator] = useState<CreatorProfileData | null>(null);
  const [posts, setPosts] = useState<UserPost[]>([]);
  const [theme, setTheme] = useState("neon");
  const [interests, setInterests] = useState<string[]>([]);
  const [status, setStatus] = useState<ProfileStatus>({
    status_emoji: "😊",
    status_text: "",
    currently_doing: "",
  });
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [followModalOpen, setFollowModalOpen] = useState(false);
  const [followModalTab, setFollowModalTab] = useState<FollowTab>("followers");

  const themeConfig = useMemo(
    () => PROFILE_THEMES.find((option) => option.key === theme) || PROFILE_THEMES[0],
    [theme]
  );

  const photos = useMemo(() => posts.filter((post) => post.post_type === "photo"), [posts]);
  const clips = useMemo(() => posts.filter((post) => post.post_type === "clip"), [posts]);
  const thoughts = useMemo(() => posts.filter((post) => post.post_type === "thought"), [posts]);

  const creatorAsUserProfile: UserProfile | null = creator
    ? {
        ...creator,
        created_at: creator.joined_at || new Date().toISOString(),
      }
    : null;

  useEffect(() => {
    const loadData = async () => {
      const identity = profileId || username;
      if (!identity) return;
      setLoading(true);

      const me = await clipsApi.getCurrentProfile();
      if (me) {
        setCurrentProfileId(me.id);
      }

      const profileRes = profileId
        ? await supabase
            .from("profiles")
            .select(
              "id, username, display_name, bio, avatar_url, age, birthday, gender, relationship_status, is_online, joined_at, currently_watching, currently_watching_cover, currently_listening_title, currently_listening_artist, currently_listening_cover, is_private"
            )
            .eq("id", profileId)
            .maybeSingle()
        : await supabase
            .from("profiles")
            .select(
              "id, username, display_name, bio, avatar_url, age, birthday, gender, relationship_status, is_online, joined_at, currently_watching, currently_watching_cover, currently_listening_title, currently_listening_artist, currently_listening_cover, is_private"
            )
            .eq("username", String(username).toLowerCase())
            .maybeSingle();

      const target = profileRes.data as CreatorProfileData | null;

      if (!target) {
        setCreator(null);
        setPosts([]);
        setInterests([]);
        setFollowersCount(0);
        setFollowingCount(0);
        setIsFollowing(false);
        setLoading(false);
        return;
      }

      const [postsRes, followRes, followersRes, followingRes, themeRes, interestsRes, statusRes] = await Promise.all([
        supabase
          .from("posts")
          .select("id, profile_id, post_type, media_url, thumbnail_url, caption, tags, likes_count, comments_count, shares_count, created_at")
          .eq("profile_id", target.id)
          .order("created_at", { ascending: false }),
        me
          ? (supabase as any)
              .from("profile_follows")
              .select("id")
              .eq("follower_profile_id", me.id)
              .eq("following_profile_id", target.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        (supabase as any)
          .from("profile_follows")
          .select("id", { count: "exact", head: true })
          .eq("following_profile_id", target.id),
        (supabase as any)
          .from("profile_follows")
          .select("id", { count: "exact", head: true })
          .eq("follower_profile_id", target.id),
        supabase.from("profile_themes").select("theme_key").eq("profile_id", target.id).maybeSingle(),
        supabase
          .from("profile_interests")
          .select("interest_key, display_order")
          .eq("profile_id", target.id)
          .order("display_order"),
        supabase
          .from("profile_status")
          .select("status_emoji, status_text, currently_doing")
          .eq("profile_id", target.id)
          .maybeSingle(),
      ]);

      setCreator(target);
      if (postsRes.data) {
        const normalizedPosts = (postsRes.data as any[]).map((post) => ({
          ...post,
          caption: post.caption || "",
          tags: post.tags || [],
          likes_count: post.likes_count || 0,
          comments_count: post.comments_count || 0,
          shares_count: post.shares_count || 0,
        }));
        setPosts(normalizedPosts as UserPost[]);
      }
      setIsFollowing(Boolean((followRes as any).data));
      setFollowersCount(Number((followersRes as any).count || 0));
      setFollowingCount(Number((followingRes as any).count || 0));
      setTheme(themeRes.data?.theme_key || "neon");
      setInterests((interestsRes.data || []).map((item) => item.interest_key));
      setStatus(
        statusRes.data || {
          status_emoji: "😊",
          status_text: "",
          currently_doing: "",
        }
      );
      setLoading(false);
    };

    loadData();
  }, [profileId, username]);

  const toggleFollow = async () => {
    if (!currentProfileId || !creator?.id || currentProfileId === creator.id) return;

    const previous = isFollowing;
    const nextFollowing = !previous;
    setIsFollowing(nextFollowing);
    setFollowersCount((prev) => Math.max(0, prev + (previous ? -1 : 1)));
    try {
      await clipsApi.toggleFollow(currentProfileId, creator.id, previous);
      if (nextFollowing) {
        const { data: postRows } = await supabase
          .from("posts")
          .select("id, profile_id, post_type, media_url, thumbnail_url, caption, tags, likes_count, comments_count, shares_count, created_at")
          .eq("profile_id", creator.id)
          .order("created_at", { ascending: false });
        setPosts((postRows || []) as UserPost[]);
      } else if (creator.is_private) {
        setPosts([]);
      }
    } catch {
      setIsFollowing(previous);
      setFollowersCount((prev) => Math.max(0, prev + (previous ? 1 : -1)));
    }
  };

  const handleShareProfile = async () => {
    if (!creator) return;

    const profileUrl = `${window.location.origin}/profile/${creator.username}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${creator.display_name} on Filos`,
          url: profileUrl,
        });
      } else {
        await navigator.clipboard.writeText(profileUrl);
      }
      toast.success("Profile link ready to share");
    } catch {
      toast.error("Share cancelled");
    }
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (!creator) {
    return <div className="min-h-screen flex items-center justify-center">Creator not found.</div>;
  }

  const joinedText = creator.joined_at
    ? `joined ${formatDistanceToNow(new Date(creator.joined_at), { addSuffix: false })} ago`
    : "";

  const isDark = themeConfig.textColor === "text-white";
  const nameColor = isDark ? "text-white" : "text-gray-900";
  const subtitleColor = isDark ? "text-white/70" : "text-gray-700";
  const iconColor = isDark ? "text-white" : "text-gray-800";
  const btnBg = isDark ? "bg-white/20 backdrop-blur-sm" : "bg-black/10 backdrop-blur-sm";
  const showFollowButton = currentProfileId && currentProfileId !== creator.id;

  const profileInterests = interests.length
    ? interests
    : INTEREST_OPTIONS.slice(0, 4).map((interest) => interest.key);

  return (
    <div
      className="min-h-screen transition-all duration-500 ease-in-out pb-20"
      style={{ background: themeConfig.cssGradient }}
    >
      <div className="px-4 pt-4 pb-2 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className={`p-2 rounded-full ${btnBg}`}>
          <ArrowLeft size={18} className={iconColor} />
        </button>

        <div className="flex items-center gap-2">
          <button onClick={handleShareProfile} className={`p-2 rounded-full ${btnBg}`}>
            <Share2 size={18} className={iconColor} />
          </button>
          {showFollowButton && (
            <Button
              size="sm"
              variant={isFollowing ? "secondary" : "default"}
              onClick={toggleFollow}
              className="h-9"
            >
              {isFollowing ? <UserMinus size={14} className="mr-1" /> : <UserPlus size={14} className="mr-1" />}
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>
      </div>

      <div className="px-5 pb-1">
        <div className="flex items-center gap-2">
          <h1 className={`text-2xl font-black ${nameColor}`}>{creator.display_name}</h1>
          {creator.is_private && <Lock size={16} className={subtitleColor} aria-label="Private account" />}
          {creator.is_online && <div className="w-3 h-3 rounded-full bg-green-400 border-2 border-white shadow-sm" />}
        </div>
        <p className={`text-xs font-semibold ${subtitleColor}`}>@{creator.username}</p>
        {joinedText && <p className={`text-xs font-semibold ${subtitleColor}`}>{joinedText}</p>}
      </div>

      <div className="pb-24 max-w-md mx-auto px-4 space-y-3 mt-2">
        <div className="flex gap-3 items-start">
          <div className="relative shrink-0">
            <div className={`p-1 rounded-2xl bg-gradient-to-br ${themeConfig.gradient}`}>
              <img
                src={creator.avatar_url || "https://via.placeholder.com/100"}
                alt={creator.display_name}
                className="w-24 h-24 rounded-xl object-cover border-2 border-white"
              />
            </div>
          </div>

          <div className={`flex-1 rounded-2xl ${themeConfig.cardStyle} p-4 text-sm ${themeConfig.textColor}`}>
            {creator.age && (
              <div className="flex gap-2">
                <span className="font-bold">age</span>
                <span>{creator.age}</span>
              </div>
            )}
            {creator.gender && (
              <div className="flex gap-2">
                <span className="font-bold">gender</span>
                <span>{creator.gender}</span>
              </div>
            )}
            {creator.relationship_status && (
              <div className="flex gap-2">
                <span className="font-bold">relationship status</span>
                <span className="tracking-widest">{creator.relationship_status}</span>
              </div>
            )}
            <div className="mt-3 flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  if (!creator.is_private || isFollowing || currentProfileId === creator.id) {
                    setFollowModalTab("followers");
                    setFollowModalOpen(true);
                  }
                }}
                className="hover:underline text-left"
              >
                <strong>{followersCount}</strong> followers
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!creator.is_private || isFollowing || currentProfileId === creator.id) {
                    setFollowModalTab("following");
                    setFollowModalOpen(true);
                  }
                }}
                className="hover:underline text-left"
              >
                <strong>{followingCount}</strong> following
              </button>
            </div>
          </div>
        </div>

        {creator.bio && (
          <div className={`rounded-2xl ${themeConfig.cardStyle} p-4`}>
            <p className={`text-xs font-bold ${themeConfig.textColor} opacity-70 mb-1 lowercase`}>about me</p>
            <p className={`text-sm ${themeConfig.textColor}`}>{creator.bio}</p>
          </div>
        )}

        {!creator.is_private || isFollowing || currentProfileId === creator.id ? (
          <>
            {(status.status_text || status.currently_doing) && (
              <div className={`rounded-2xl ${themeConfig.cardStyle} p-3`}>
                <StatusEditor status={status} onSave={() => undefined} readOnly />
              </div>
            )}

            {creatorAsUserProfile && <ProfileCurrently profile={creatorAsUserProfile} interests={profileInterests} />}

            <div className={`${themeConfig.cardStyle} rounded-2xl overflow-hidden`}>
              <ProfileContentTabs photos={photos} clips={clips} thoughts={thoughts} />
            </div>
          </>
        ) : (
          <div className={`rounded-2xl ${themeConfig.cardStyle} p-8 text-center space-y-3`}>
            <div className="w-12 h-12 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center mx-auto">
              <Lock size={22} className={themeConfig.textColor} />
            </div>
            <div>
              <h3 className={`text-sm font-bold ${themeConfig.textColor}`}>This account is private</h3>
              <p className={`text-xs ${themeConfig.textColor} opacity-75 mt-1`}>
                Follow @{creator.username} to see their posts, clips, thoughts, and stories.
              </p>
            </div>
            {currentProfileId && (
              <Button size="sm" onClick={toggleFollow} className="rounded-full px-5">
                <UserPlus size={14} className="mr-1.5" />
                Follow
              </Button>
            )}
          </div>
        )}
      </div>
      <FollowListModal
        open={followModalOpen}
        onOpenChange={setFollowModalOpen}
        targetProfileId={creator.id}
        currentProfileId={currentProfileId}
        username={creator.username}
        initialTab={followModalTab}
      />
    </div>
  );
};

export default CreatorProfile;
